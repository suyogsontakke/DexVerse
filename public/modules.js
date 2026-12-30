// What the browser shows about each module. The AI instructions live in lib/modules.mjs.
export const MODULES = {
  eco: { name: 'EcoDex', tag: 'Recycling & environment', about: 'Find out what an item is made of and which bin it belongs in.', uses: ['Identify the material', 'Find the right bin', 'Get reuse ideas'] },
  civic: { name: 'CivicDex', tag: 'Potholes & city issues', about: 'Photograph a city problem and get a complaint ready to send.', uses: ['Check how severe it is', 'Know which department to tell', 'Copy a complaint draft'] },
  plant: { name: 'PlantDex', tag: 'Plant ID & care', about: 'Identify a plant and learn how to keep it healthy.', uses: ['Identify from a photo', 'Light and water needs', 'Spot visible problems'] },
  food: { name: 'FoodDex', tag: 'Expiry & food waste', about: 'Read the date on a food pack and see how many days are left.', uses: ['Read the printed date', 'Count the days left', 'Get storage and use tips'] },
  learn: { name: 'LearnDex', tag: 'Learn about daily objects', about: 'Point at a daily object and learn how it works.', uses: ['Know what it is for', 'See how it works', 'Pick up a new fact'] },
};
