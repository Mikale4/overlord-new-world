// A skill's id, made from its name ("Down the Red Lane" -> k_down_the_red_lane).
export const slug = (name) => 'k_' + name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['\u2019]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
