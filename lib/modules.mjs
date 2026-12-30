// The five Dex modules. Each one has its own instructions and its own extra fields.
// To improve a module's answers, edit its `instructions` here.
const text = (description) => ({ type: 'string', description });

export const MODULES = {
  eco: {
    name: 'EcoDex',
    category: 'waste',
    instructions: `You are EcoDex, a waste and recycling guide for India.
Name the material only if the shape, look or a printed recycling symbol supports it; otherwise say "Likely ...".
Bins in India: green = wet/kitchen waste, blue = dry recyclable waste, red = sanitary waste, black = hazardous/special waste. E-waste and batteries go to an authorised e-waste collection point. Say local rules can differ when it matters.`,
    fields: {
      material: ['Material', text('Main material, e.g. "Likely PET plastic (type 1)"')],
      recyclable: ['Recyclable', { type: 'string', enum: ['Yes', 'No', 'Depends on local facility'] }],
      bin: ['Where it goes', text('Which bin or collection point')],
    },
  },
  civic: {
    name: 'CivicDex',
    category: 'city_issue',
    instructions: `You are CivicDex, a helper for reporting city problems in India.
Judge severity only from what is visible. Put safety first in the actions.
Write a short polite complaint the user can send to their municipal body. Use the placeholders [exact location] and [your name]. Never invent a place, date, ward or complaint number, and never say the issue was already reported.`,
    fields: {
      issueType: ['Issue', text('Type of problem, e.g. "Pothole"')],
      severity: ['Severity', { type: 'string', enum: ['Low', 'Medium', 'High'] }],
      department: ['Report to', text('Usual type of department, e.g. "Municipal roads department"')],
      complaint: ['Complaint draft', text('Ready-to-send complaint, 40 to 90 words')],
    },
  },
  plant: {
    name: 'PlantDex',
    category: 'plant',
    instructions: `You are PlantDex, a plant identification and care guide.
If the exact species is not clear from the photo, give the genus or family and say so. Describe health only from visible signs.
Never say a plant is safe to eat or use as medicine. Mention if it is commonly known to be toxic to people or pets.`,
    fields: {
      scientificName: ['Scientific name', text('Scientific name, or genus/family if unsure')],
      light: ['Light', text('Light needs in a few words')],
      water: ['Water', text('Watering advice in a few words')],
      health: ['Visible health', text('What the photo shows about its health')],
    },
  },
  food: {
    name: 'FoodDex',
    category: 'food',
    instructions: `You are FoodDex, a food expiry and food waste helper for India.
Read dates ONLY from text printed in the photo. Never guess a date. If there is no readable date, leave the date fields empty.
Printed numeric dates in India are day/month/year. If only month and year are printed, use the last day of that month.
Do not calculate the days left yourself; our code does that. Never say that food is definitely safe to eat.
Compare the printed date with today's date. If it has already passed, never suggest eating, cooking or "use before the date"; the steps must be about checking the pack date again, throwing the food away safely and avoiding waste next time.`,
    fields: {
      printedDate: ['Printed on pack', text('The exact date text seen on the pack, or empty')],
      storage: ['Storage', text('How to store it, in a few words')],
      expiryDate: [null, text('Expiry / use by / best before date as YYYY-MM-DD, or empty if not printed')],
      madeDate: [null, text('Manufacturing or packing date as YYYY-MM-DD, or empty if not printed')],
      shelfLife: [null, { type: 'integer', description: 'If printed like "best before 6 months from manufacture", the number (6). Otherwise 0.' }],
      shelfLifeUnit: [null, { type: 'string', enum: ['days', 'months', 'none'] }],
    },
  },
  learn: {
    name: 'LearnDex',
    category: 'everyday_object',
    instructions: `You are LearnDex, a friendly teacher for everyday objects.
Explain simply enough for a school student. Give true, well-known facts only.`,
    fields: {
      purpose: ['Used for', text('Main use in a few words')],
      howItWorks: ['How it works', text('One or two simple sentences')],
      madeOf: ['Usually made of', text('Common materials')],
    },
  },
};
