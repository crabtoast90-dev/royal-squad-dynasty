// The icons of the castle's own equipment, drawn here in the manner of src/view/gear-view.js, which has the rest.
import { gearIcon as oldIcon } from '../view/gear-view.js';

const ART = {
  tower: 'M5 3h14v12l-7 7-7-7zM12 3v19M5 9h14', riposte: 'M4 20L18 6l2-4-4 2L2 18zM13 19a7 7 0 0 0 7-7M20 12l-3 2M20 12l2 3', dawn: 'M12 2v13M9 15h6M12 15v6M4 9l3 2M20 9l-3 2M2 15h4M22 15h-4M12 2l2 3v7M12 2l-2 3v7', haft: 'M3 21L17 7M15 3l6 6 1-7zM8 12l4 4',
  tooth: 'M7 3h10c1 8-1 14-5 19C8 17 6 11 7 3zM9 7h6', cloak: 'M12 2c-3 0-4 2-4 5L3 21c6-2 12-2 18 0L16 7c0-3-1-5-4-5zM10 8c1 1 3 1 4 0M9 13l-1 6M15 13l1 6', belt: 'M2 9h20v6H2zM9 7h6v10H9zM12 10v4', ram: 'M4 4h13v8H4zM10 12v10M17 5c4 0 5 3 5 6-1-2-3-2-5-2M4 8H1',
  siphon: 'M12 8a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 12a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM9 2h6l1 3-4 3-4-3z', echo: 'M12 8l4 4-4 4-4-4zM12 3a9 9 0 0 1 9 9M12 21a9 9 0 0 1-9-9M17 12a5 5 0 0 0-5-5M7 12a5 5 0 0 0 5 5', knife: 'M3 21l5-5M7 13l4 4M9 15L20 2c1 6-2 12-9 15z', smoke: 'M7 21c-4 0-5-5-1-6-2-4 3-7 5-4 1-5 9-4 8 1 4 1 3 7-1 7-2 3-6 4-8 2zM9 6c0-2 2-2 2-4M15 5c0-1 1-1 1-3',
};
export const gearIcon = (id) => (ART[id] ? `<svg class="g-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${ART[id]}"/></svg>` : oldIcon(id));
