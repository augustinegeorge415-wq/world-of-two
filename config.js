// Edit the invitation questions here. Each has two answers and a reply for each.
export const QUESTIONS = [
  { question: 'If we could escape for a day, where would you go?', answers: ['A quiet little café', 'Somewhere under the stars'], replies: ['Coffee and conversations sound perfect.', 'A sky full of stars, and time to talk.'] },
  { question: 'What makes a moment feel special?', answers: ['Little thoughtful things', 'Laughing until it hurts'], replies: ['The little things are often the biggest.', 'Here’s to more reasons to laugh.'] },
  { question: 'Pick a soundtrack for a lovely evening.', answers: ['Soft acoustic songs', 'Our favorite playlist'], replies: ['A gentle soundtrack for a gentle moment.', 'A playlist worth remembering.'] },
  { question: 'Which sounds like a lovely first date?', answers: ['Coffee and a long walk', 'A movie and snacks'], replies: ['Simple moments can be wonderful.', 'Popcorn and a good story.'] },
  { question: 'What would you rather discover together?', answers: ['A hidden little place', 'A new favorite food'], replies: ['A little adventure sounds lovely.', 'Good food and good company.'] },
  { question: 'Shall we make an ordinary day a little more memorable?', answers: ['That sounds sweet', 'Let’s see what happens'], replies: ['One small moment at a time.', 'No expectations, just a little possibility.'] }
];
export const TEASES = ['A little nervous heart, that’s all.', 'Okay, okay — your choice always matters.', 'No tricks now. Take your time.'];
export const MAP = { width: 960, height: 720, centerX: 480, centerY: 360, radiusX: 424, radiusY: 310, spawn: { host: [457, 357], guest: [503, 357] }, speed: 165, syncMs: 67, interactRadius: 86, lagoon: { x: 740, y: 385, rx: 100, ry: 72 } };
// Add ONE object to PLACES to create another destination. Coordinates are world pixels.
// icon: cafe, cinema, shops, lagoon, garden, bench, or any other string (generic pavilion).
// activity.kind: questions, choices, ride. See README for the fields of each kind.
export const PLACES = [
  { id:'cafe', name:'Cafe', icon:'cafe', emoji:'☕', x:252, y:218, color:0xc98c78, description:'Something warm, something sweet.', activity:{ kind:'questions', title:'Coffee for two', questions:['What is your favorite way to spend a free afternoon?','What is a small thing that always makes you smile?','What is a place you would love to visit?','What is your ideal first date?'], plan:'Coffee on Saturday at 4?' } },
  { id:'cinema', name:'Cinema', icon:'cinema', emoji:'🎞', x:484, y:166, color:0x827ca8, description:'A story and a bucket of popcorn.', activity:{ kind:'choices', title:'See you at the movies', prompt:'Choose your movie mood.', options:['Romantic comedy','Adventure','Mystery','Animated comfort movie'], plan:'Movie and popcorn this Saturday evening?' } },
  { id:'shops', name:'Shops', icon:'shops', emoji:'🛍', x:698, y:224, color:0xd99d71, description:'Wander through little storefronts.', activity:{ kind:'choices', title:'A day of little finds', prompt:'Choose a shopping day plan.', options:['Bookshop and café','Street market','Window shopping','Thrift shop adventure'], plan:'A shopping walk and snacks on Sunday?' } },
  { id:'lagoon', name:'Lagoon', icon:'lagoon', emoji:'⛵', x:627, y:416, color:0x6d9fac, description:'Row together on quiet water.', activity:{ kind:'ride', title:'A boat for two', duration:18, plan:'A lakeside walk together this weekend?' } },
  { id:'garden', name:'Garden', icon:'garden', emoji:'🌷', x:260, y:466, color:0xb27b9b, description:'Flowers, butterflies and slow walks.', activity:{ kind:'questions', title:'Among the flowers', questions:['Which flower or season feels most like you?','What is something you hope to try this year?'], plan:'A garden walk together on Sunday morning?' } },
  { id:'bench', name:'Sunset Bench', icon:'bench', emoji:'🌅', x:492, y:568, color:0xbb8264, description:'A quiet seat as the sun goes down.', activity:{ kind:'choices', title:'The golden hour', prompt:'How would you spend a sunset together?', options:['A quiet walk','A picnic','Taking photos','Listening to music'], plan:'Shall we watch the sunset together this weekend?' } }
];
