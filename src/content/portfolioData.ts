// Portfolio content shared by the main site (App.tsx) and the /map mobile view.
import type { DetailEntry } from "../components/Card";

export const workDetails: DetailEntry[] = [
  {
    title: "Software Engineering Intern",
    meta: "Municipal Property Assessment Corporation",
    description: "",
    logo: "/logos/mpac_logo.jpeg",
    logoLink: "https://mpac.ca/",
    website: "https://mpac.ca/",
    linkedin: "https://www.linkedin.com/company/mpac/posts/?feedView=all",
    period: "May 2026 to Present",
  },
  {
    title: "Software Engineering Intern",
    meta: "Ayro",
    description: "",
    logo: "/logos/ayro.png",
    logoLink: "https://www.ayro.vc/",
    website: "https://www.ayro.vc/",
    linkedin: "https://www.linkedin.com/company/ayro1/posts/?feedView=all",
    period: "May 2025 to Aug 2025",
  },
  {
    title: "K - 12 Mathematics Tutor",
    meta: "One Step Forward",
    description: "",
    logo: "/logos/osftutors_logo.jpeg",
    logoLink: "https://osftutors.com/",
    website: "https://osftutors.com/",
    linkedin: "https://www.linkedin.com/company/osftutors/posts/?feedView=all",
    period: "Jan 2024 to Dec 2024",
  },
  {
    title: "Teaching Assistant",
    meta: "Morton Way Public School",
    description: "",
    logo: "/logos/morton-way.png",
    logoLink: "https://mortonway.peelschools.org/",
    website: "https://mortonway.peelschools.org/",
    period: "Jan 2023 to Aug 2023",
  },
];

export const educationDetails: DetailEntry[] = [
  {
    title: "B.Sc. Computer Science",
    meta: "McMaster University, Expected April 2029",
    description: "",
    logo: "/logos/maclogo.png",
    tags: [
      "Data Structures & Algorithms",
      "Computer Architecture",
      "Linux/Unix/C",
      "Java/Python",
      "Software Development",
    ],
  },
  {
    title: "Machine Learning Research Assistant",
    meta: "McMaster University",
    description: "",
    period: "Jan 2026 to May 2026",
  },
  {
    title: "Chief Technology Officer",
    meta: "McMaster Investments Club",
    description: "",
    website: "https://www.lexingworth.com/",
    linkedin:
      "https://www.linkedin.com/company/lexingworth/posts/?feedView=all",
    period: "Sep 2025 to Present",
  },
  {
    title: "OSSD",
    meta: "Brampton Centennial Secondary School",
    description: "",
    logo: "/logos/Brampton_Centennial_Secondary_School_logo.svg.png",
    logoLink: "https://bramptoncentennial.peelschools.org/",
    website: "https://bramptoncentennial.peelschools.org/",
    tags: [
      "Robotics Team Exec",
      "DECA Treasurer",
      "Grade 12 Advanced Functions Award",
      "Grade 12 Computer Science Award",
      "97.2% Average",
    ],
    period: "Sep 2020 to Jun 2024",
  },
];

export const projectDetails: DetailEntry[] = [
  {
    title: "KarahiHub",
    meta: "",
    description: "South Asian recipe platform with RAG-powered AI assistant.",
    logo: "/logos/karahi-hub.png",
    github: "https://github.com/UmerQureshi21",
    deployedLink: "https://karahi-hub.vercel.app/",
    tags: ["Java", "Spring Boot", "React", "TypeScript", "PostgreSQL"],
  },
  {
    title: "TripSlice",
    meta: "",
    description:
      "AI vacation montage generator for trimming and combining videos.",
    logo: "/logos/trip-slice.png",
    github: "https://github.com/UmerQureshi21",
    deployedLink: "https://tidier-azure.vercel.app/",
    tags: ["Java", "Spring Boot", "React", "TypeScript", "AWS", "Docker"],
  },
  {
    title: "TrailSense",
    meta: "",
    description: "Mountain biking trail finder with semantic search and maps.",
    github: "https://github.com/UmerQureshi21",
    tags: ["Flask", "React", "TypeScript", "AWS", "MongoDB"],
  },
];

export const outroLinks = [
  { label: "GitHub", href: "https://github.com/UmerQureshi21" },
  { label: "LinkedIn", href: "https://linkedin.com/in/umerqureshi-m" },
  { label: "Email", href: "mailto:umerqis21@gmail.com" },
  { label: "X", href: "https://x.com/qureshi2106" },
];

// Open source contributions (shown as their own section on the /map mobile view).
export const openSourceDetails: DetailEntry[] = [
  {
    title: "RabbitMQ Java Client",
    meta: "Shipped a feature: set the user ID of published messages from the connection's username",
    description: "",
    logo: "/journey/rabbitmq.svg",
    github: "https://github.com/rabbitmq/rabbitmq-java-client/pulls?q=is%3Apr+author%3AUmerQureshi21",
  },
];
