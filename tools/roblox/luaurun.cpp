// Minimal Luau runner: runs a file; provides __loadfile(path) -> function (compiled chunk) for a Lua-side require,
// __loadstring(src, chunkname) -> function, __readfile(path) -> string, __clock() -> seconds, __exit(code), __listdir(path), __exists(path).
// Used only to run the translated tests outside Roblox (tools/roblox/run_tests.mjs).
//
// Build against the Luau sources (https://github.com/luau-lang/luau, or the luau0-src crate):
//   L=path/to/luau; F="-O2 -std=c++17 -DLUA_VECTOR_SIZE=3"
//   I="-I$L/VM/include -I$L/Compiler/include -I$L/Common/include -I$L/Ast/include -I$L/Bytecode/include"
//   mkdir -p obj && for d in VM Compiler Ast Bytecode Common; do for f in $L/$d/src/*.cpp; do
//     g++ $F '-DLUA_API=extern "C"' '-DLUACODE_API=extern "C"' $I -c $f -o obj/$(basename $f .cpp)_$d.o; done; done
//   g++ $F '-DLUA_API=extern "C"' '-DLUACODE_API=extern "C"' $I -c luaurun.cpp -o main.o
//   g++ -O2 main.o obj/*.o -o bin/luaurun -lpthread
// Keep Luau's default limits (LUAI_MAXCSTACK 8000, LUAI_MAXCCALLS 200): they are Roblox's, so a test that passes here
// does not overflow there. Every object must use the same LUA_VECTOR_SIZE, or the VM crashes (SIGILL) on start.
#include "lua.h"
#include "lualib.h"
#include "luacode.h"
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <string>
#include <fstream>
#include <sstream>
#include <chrono>
#include <dirent.h>
#include <sys/stat.h>
#include <thread>
#include <csignal>
#include <unistd.h>
#include <atomic>
#include <unordered_map>
#include <unordered_set>
#include <vector>
#include <algorithm>
// Sampling profiler: LUAU_PROF=<file> writes the hottest lines (self) and functions (inclusive) there at exit.
static std::atomic<int> g_tick{0};
static std::unordered_map<std::string, long> g_self, g_incl;
static long g_samples = 0;
static const char* g_profOut = nullptr;
static void profInterrupt(lua_State* L, int gc) {
  if (gc >= 0 || !g_tick.exchange(0)) return;
  g_samples++;
  lua_Debug ar; std::unordered_set<std::string> seen; char buf[600];
  for (int lvl = 0; lvl < 200 && lua_getinfo(L, lvl, "sln", &ar); lvl++) {
    if (lvl == 0) { snprintf(buf, sizeof buf, "%s:%d", ar.short_src, ar.currentline); g_self[buf]++; }
    snprintf(buf, sizeof buf, "%s:%d %s", ar.short_src, ar.linedefined, ar.name ? ar.name : "?");
    if (seen.insert(buf).second) g_incl[buf]++;
  }
}
static void profDump() {
  if (!g_profOut) return;
  FILE* f = fopen(g_profOut, "w"); if (!f) return;
  auto top = [&](const char* title, std::unordered_map<std::string, long>& m) {
    std::vector<std::pair<std::string, long>> v(m.begin(), m.end());
    std::sort(v.begin(), v.end(), [](auto& a, auto& b) { return a.second > b.second; });
    fprintf(f, "== %s (%ld samples)\n", title, g_samples);
    for (size_t i = 0; i < v.size() && i < 80; i++) fprintf(f, "%6.2f%% %s\n", 100.0 * v[i].second / (g_samples ? g_samples : 1), v[i].first.c_str());
  };
  top("self (line)", g_self); top("inclusive (function)", g_incl);
  fclose(f);
}
static bool readAll(const char* p, std::string& out) { std::ifstream f(p, std::ios::binary); if (!f) return false; std::stringstream ss; ss << f.rdbuf(); out = ss.str(); return true; }
static int loadChunk(lua_State* L, const std::string& src, const char* chunkname) {
  size_t bcSize = 0; lua_CompileOptions opts = {}; opts.optimizationLevel = 1; opts.debugLevel = 1;
  char* bc = luau_compile(src.data(), src.size(), &opts, &bcSize);
  int r = luau_load(L, chunkname, bc, bcSize, 0); free(bc); return r;
}
static int l_loadfile(lua_State* L) {
  const char* p = luaL_checkstring(L, 1); std::string src;
  if (!readAll(p, src)) { lua_pushnil(L); lua_pushfstring(L, "cannot read %s", p); return 2; }
  std::string name = std::string("@") + p;
  if (loadChunk(L, src, name.c_str()) != 0) { lua_pushnil(L); lua_insert(L, -2); return 2; }
  return 1;
}
static int l_loadstring(lua_State* L) {
  size_t n; const char* src = luaL_checklstring(L, 1, &n); const char* name = luaL_optstring(L, 2, "=loadstring");
  if (loadChunk(L, std::string(src, n), name) != 0) { lua_pushnil(L); lua_insert(L, -2); return 2; }
  return 1;
}
static int l_readfile(lua_State* L) { const char* p = luaL_checkstring(L, 1); std::string s; if (!readAll(p, s)) { lua_pushnil(L); return 1; } lua_pushlstring(L, s.data(), s.size()); return 1; }
static int l_writefile(lua_State* L) { const char* p = luaL_checkstring(L, 1); size_t n; const char* s = luaL_checklstring(L, 2, &n); FILE* f = fopen(p, "wb"); if (!f) return 0; fwrite(s, 1, n, f); fclose(f); lua_pushboolean(L, 1); return 1; }
static int l_clock(lua_State* L) { using namespace std::chrono; lua_pushnumber(L, duration<double>(steady_clock::now().time_since_epoch()).count()); return 1; }
static int l_exit(lua_State* L) { fflush(stdout); profDump(); exit((int)luaL_optinteger(L, 1, 0)); return 0; }
static int l_write(lua_State* L) { size_t n; const char* s = luaL_checklstring(L, 1, &n); fwrite(s, 1, n, stdout); return 0; }
static int l_listdir(lua_State* L) {
  const char* p = luaL_checkstring(L, 1); DIR* d = opendir(p); if (!d) { lua_pushnil(L); return 1; }
  lua_newtable(L); int i = 0; struct dirent* e;
  while ((e = readdir(d))) {
    if (!strcmp(e->d_name, ".") || !strcmp(e->d_name, "..")) continue;
    std::string full = std::string(p) + "/" + e->d_name; struct stat st; bool isdir = stat(full.c_str(), &st) == 0 && S_ISDIR(st.st_mode);
    lua_newtable(L); lua_pushstring(L, e->d_name); lua_setfield(L, -2, "name"); lua_pushboolean(L, isdir); lua_setfield(L, -2, "dir"); lua_rawseti(L, -2, ++i);
  }
  closedir(d); return 1;
}
static int l_exists(lua_State* L) { struct stat st; lua_pushboolean(L, stat(luaL_checkstring(L, 1), &st) == 0); return 1; }
static int l_traceback(lua_State* L) { const char* msg = lua_tostring(L, 1); luaL_traceback(L, L, msg, 1); return 1; }
int main(int argc, char** argv) {
  if (argc < 2) { fprintf(stderr, "usage: luaurun file.luau [args]\n"); return 2; }
  lua_State* L = luaL_newstate(); luaL_openlibs(L);
  if ((g_profOut = getenv("LUAU_PROF"))) {
    lua_callbacks(L)->interrupt = profInterrupt;
    std::thread([] { for (;;) { std::this_thread::sleep_for(std::chrono::milliseconds(1)); g_tick = 1; } }).detach();
    signal(SIGTERM, [](int) { profDump(); _exit(143); }); // `timeout` still leaves a profile
  }
  lua_pushcfunction(L, l_loadfile, "__loadfile"); lua_setglobal(L, "__loadfile");
  lua_pushcfunction(L, l_readfile, "__readfile"); lua_setglobal(L, "__readfile");
  lua_pushcfunction(L, l_loadstring, "__loadstring"); lua_setglobal(L, "__loadstring");
  lua_pushcfunction(L, l_writefile, "__writefile"); lua_setglobal(L, "__writefile");
  lua_pushcfunction(L, l_clock, "__clock"); lua_setglobal(L, "__clock");
  lua_pushcfunction(L, l_exit, "__exit"); lua_setglobal(L, "__exit");
  lua_pushcfunction(L, l_write, "__write"); lua_setglobal(L, "__write");
  lua_pushcfunction(L, l_listdir, "__listdir"); lua_setglobal(L, "__listdir");
  lua_pushcfunction(L, l_exists, "__exists"); lua_setglobal(L, "__exists");
  lua_newtable(L); for (int i = 2; i < argc; i++) { lua_pushstring(L, argv[i]); lua_rawseti(L, -2, i - 1); } lua_setglobal(L, "__args");
  std::string src; if (!readAll(argv[1], src)) { fprintf(stderr, "cannot read %s\n", argv[1]); return 2; }
  std::string name = std::string("@") + argv[1];
  lua_pushcfunction(L, l_traceback, "traceback");
  if (loadChunk(L, src, name.c_str()) != 0) { fprintf(stderr, "%s\n", lua_tostring(L, -1)); return 1; }
  if (lua_pcall(L, 0, 0, -2) != 0) { fprintf(stderr, "%s\n", lua_tostring(L, -1)); profDump(); return 1; }
  profDump();
  return 0;
}
