// Original in-engine choreography; preview only until calendar integration is tested.
import { registerScene } from '../registry.js';
export const SHALLTEAR_DUEL = {
  "id": "shalltear_duel",
  "title": "Ainz versus Shalltear",
  "env": {
    "hour": 21,
    "weather": "clear"
  },
  "actors": {
    "ainz": {
      "model": "ainz_unmasked",
      "name": "Ainz Ooal Gown",
      "at": [
        -12,
        0
      ],
      "face": "shalltear"
    },
    "shalltear": {
      "model": "shalltear_armor",
      "name": "Shalltear Bloodfallen",
      "at": [
        12,
        0
      ],
      "face": "ainz"
    },
    "aura": {
      "model": "aura",
      "name": "Aura Bella Fiora",
      "at": [
        -25,
        -15
      ],
      "face": [
        0,
        0
      ]
    },
    "mare": {
      "model": "mare",
      "name": "Mare Bello Fiore",
      "at": [
        -25,
        -19
      ],
      "face": [
        0,
        0
      ]
    }
  },
  "sequences": [
    {
      "id": "arrival",
      "steps": [
        {
          "do": "camera",
          "shot": "wide",
          "on": [
            "ainz",
            "shalltear"
          ],
          "height": 8
        },
        {
          "do": "title",
          "text": "The northern forest",
          "dur": 4
        },
        {
          "do": "camera",
          "shot": "over",
          "from": "aura",
          "on": "ainz"
        },
        {
          "do": "say",
          "who": "aura",
          "text": "Stay here. We must keep the clearing secure."
        },
        {
          "do": "camera",
          "shot": "close",
          "on": "ainz"
        },
        {
          "do": "say",
          "who": "ainz",
          "text": "I will bring you home, Shalltear."
        }
      ]
    },
    {
      "id": "preparation",
      "steps": [
        {
          "do": "camera",
          "shot": "orbit",
          "on": "ainz",
          "dist": 7,
          "height": 3,
          "speed": 15
        },
        {
          "do": "chant",
          "who": "ainz",
          "spells": [
            "magic_shield",
            "haste",
            "body_of_effulgent_beryl"
          ],
          "each": 3
        },
        {
          "do": "aura",
          "who": "ainz",
          "color": "#8e71ff",
          "size": 1.4
        },
        {
          "do": "wait",
          "secs": 3
        },
        {
          "do": "camera",
          "shot": "close",
          "on": "shalltear"
        },
        {
          "do": "pose",
          "who": "shalltear",
          "state": "ready"
        },
        {
          "do": "camera",
          "shot": "wide",
          "on": [
            "ainz",
            "shalltear"
          ]
        },
        {
          "do": "cast",
          "who": "ainz",
          "spell": "fallen_down",
          "target": "shalltear",
          "charge": 5,
          "hit": "hit"
        },
        {
          "do": "shake",
          "amount": 1,
          "dur": 2
        },
        {
          "do": "wait",
          "secs": 3
        }
      ]
    },
    {
      "id": "duel",
      "steps": [
        {
          "do": "music",
          "mood": "battle"
        },
        {
          "do": "camera",
          "shot": "wide",
          "on": [
            "ainz",
            "shalltear"
          ]
        },
        {
          "do": "cast",
          "who": "ainz",
          "spell": "reality_slash",
          "target": "shalltear",
          "hit": "hit"
        },
        {
          "do": "move",
          "who": "shalltear",
          "to": {
            "near": "ainz",
            "d": 2
          },
          "run": true
        },
        {
          "do": "melee",
          "who": "shalltear",
          "target": "ainz",
          "anim": "thrust",
          "hit": "block"
        },
        {
          "do": "teleport",
          "who": "ainz",
          "to": [
            -7,
            9
          ],
          "fx": "smoke",
          "face": "shalltear"
        },
        {
          "do": "camera",
          "shot": "track",
          "on": "shalltear"
        },
        {
          "do": "fly",
          "who": "shalltear",
          "height": 4,
          "dur": 2
        },
        {
          "do": "cast",
          "who": "shalltear",
          "spell": "holy_smite",
          "target": "ainz",
          "hit": "hit"
        },
        {
          "do": "shake",
          "amount": 0.7,
          "dur": 1
        },
        {
          "do": "fly",
          "who": "shalltear",
          "height": 0,
          "dur": 2
        },
        {
          "do": "camera",
          "shot": "wide",
          "on": [
            "ainz",
            "shalltear"
          ]
        },
        {
          "do": "cast",
          "who": "ainz",
          "spell": "reality_slash",
          "target": "shalltear",
          "hit": "hit"
        },
        {
          "do": "wait",
          "secs": 2
        },
        {
          "do": "move",
          "who": "shalltear",
          "to": {
            "near": "ainz",
            "d": 2
          },
          "run": true
        },
        {
          "do": "melee",
          "who": "shalltear",
          "target": "ainz",
          "anim": "thrust",
          "hit": "dodge"
        },
        {
          "do": "teleport",
          "who": "ainz",
          "to": [
            8,
            -5
          ],
          "fx": "smoke",
          "face": "shalltear"
        },
        {
          "do": "cast",
          "who": "ainz",
          "spell": "hellflame_spell",
          "target": "shalltear",
          "hit": "hit"
        },
        {
          "do": "cast",
          "who": "ainz",
          "spell": "perfect_warrior",
          "target": "ainz"
        },
        {
          "do": "equip",
          "who": "ainz",
          "look": {
            "weapon": "greatsword"
          }
        },
        {
          "do": "move",
          "who": "ainz",
          "to": {
            "near": "shalltear",
            "d": 2
          },
          "run": true
        },
        {
          "do": "melee",
          "who": "ainz",
          "target": "shalltear",
          "anim": "slash",
          "hit": "block"
        },
        {
          "do": "melee",
          "who": "shalltear",
          "target": "ainz",
          "anim": "thrust",
          "hit": "hit"
        },
        {
          "do": "melee",
          "who": "ainz",
          "target": "shalltear",
          "anim": "smash",
          "hit": "hit"
        },
        {
          "do": "teleport",
          "who": "ainz",
          "to": [
            -10,
            0
          ],
          "fx": "smoke",
          "face": "shalltear"
        },
        {
          "do": "equip",
          "who": "ainz",
          "look": {
            "weapon": "staff"
          }
        }
      ]
    },
    {
      "id": "climax",
      "steps": [
        {
          "do": "camera",
          "shot": "low",
          "on": "ainz"
        },
        {
          "do": "act",
          "who": "ainz",
          "anim": "channel"
        },
        {
          "do": "fx",
          "kind": "glow",
          "at": "ainz",
          "color": "#ffffff",
          "size": 4,
          "life": 5
        },
        {
          "do": "wait",
          "secs": 4
        },
        {
          "do": "camera",
          "shot": "wide",
          "on": [
            "ainz",
            "shalltear"
          ],
          "height": 9
        },
        {
          "do": "cast",
          "who": "ainz",
          "spell": "fallen_down",
          "target": "shalltear",
          "charge": 3,
          "hit": "hit"
        },
        {
          "do": "shake",
          "amount": 1,
          "dur": 2
        },
        {
          "do": "die",
          "who": "shalltear",
          "fx": "smoke"
        },
        {
          "do": "music",
          "mood": "none"
        },
        {
          "do": "wait",
          "secs": 3
        }
      ]
    },
    {
      "id": "aftermath",
      "steps": [
        {
          "do": "camera",
          "shot": "close",
          "on": "ainz"
        },
        {
          "do": "say",
          "who": "ainz",
          "text": "It is over. Now we can return to Nazarick."
        },
        {
          "do": "camera",
          "shot": "wide",
          "on": [
            "ainz",
            "shalltear"
          ],
          "height": 8
        },
        {
          "do": "wait",
          "secs": 5
        },
        {
          "do": "fade",
          "to": "black",
          "dur": 2
        },
        {
          "do": "title",
          "text": "Later, in Nazarick",
          "dur": 3
        },
        {
          "do": "transform",
          "who": "shalltear",
          "into": "shalltear",
          "fx": "none"
        },
        {
          "do": "revive",
          "who": "shalltear",
          "color": "#ffe8ae"
        },
        {
          "do": "pose",
          "who": "shalltear",
          "state": "kneel"
        },
        {
          "do": "fade",
          "to": "clear",
          "dur": 2
        },
        {
          "do": "wait",
          "secs": 4
        }
      ]
    }
  ]
};
registerScene(SHALLTEAR_DUEL);
