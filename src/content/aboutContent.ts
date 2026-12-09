// Personal details for the zoomed-in About section on desktop.
// Anything written in [square brackets] is a placeholder: it shows faded on the page until
// you replace it. Photos: put the image in public/ and set `src` (e.g. "/about/hike.jpg").

export const aboutContent = {
  eyebrow: "Backend · Data · Cloud",
  bio: [
    "I love building full-stack applications and AI agents. I'm quick to pick up the newest technologies, and I make a point of putting myself in uncomfortable situations, because that's where I grow the most.",
    "[A second, more personal paragraph: where you grew up, what got you into coding, and what you're like outside of work.]",
  ],

  // Short label/value pairs.
  facts: [
    { label: "Based in", value: "Toronto, Ontario" },
    { label: "Studying", value: "Computer Science, McMaster '29" },
    { label: "Working", value: "SWE Intern at MPAC" },
    { label: "Learning", value: "[something you're learning right now]" },
    { label: "Ask me about", value: "[a topic you could talk about for hours]" },
  ],

  // Up to 3 photos, shown side by side (portrait crops work best).
  photos: [
    { src: "", caption: "[Caption: e.g. a trip]" },
    { src: "", caption: "[Caption: e.g. a hobby]" },
    { src: "", caption: "[Caption: e.g. friends or family]" },
  ] as { src: string; caption: string }[],

  // About 4 hobbies: a name and one short line each.
  hobbies: [
    { name: "[Hobby]", note: "[One line about it]" },
    { name: "[Hobby]", note: "[One line about it]" },
    { name: "[Hobby]", note: "[One line about it]" },
    { name: "[Hobby]", note: "[One line about it]" },
  ],
};
