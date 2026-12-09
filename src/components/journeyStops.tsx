// Section content for the /map desktop journey.
// Only About has a picture; every other section is a single centred card with small icons
// inline next to the text they belong to.
import type { ReactNode } from "react";
import { fromImage, type SceneItem } from "./sceneConfig";
import { Logo, Note, GitHubLink, LinkedInLink, LiveLink } from "./InlineIcons";
import IconWithPopupLabel from "./IconWithPopupLabel";
import { projectDetails, workDetails } from "../content/portfolioData";

// One card per section, laid out top to bottom as (all but body optional):
//   EYEBROW (small caps)
//   body
//   Title (large)
//   FOOTNOTE (small caps)
// The section name is already shown in the black label above the card, so cards don't repeat it.
export type Stop = SceneItem & {
  eyebrow?: string;
  title?: ReactNode;
  body: ReactNode;
  footnote?: ReactNode;
};

// GitHub + live links come from the shared project data, same as the main site.
const project = (title: string) => projectDetails.find((p) => p.title === title)!;
const tripSlice = project("TripSlice");
const karahiHub = project("KarahiHub");

// Work links (company website + LinkedIn) come from the shared work data, same as the deployed site.
const job = (company: string) => workDetails.find((w) => w.meta === company)!;
const jobLinks = (company: string) => {
  const { website, linkedin } = job(company);
  return (
    <>
      {website && <LiveLink href={website} />}
      {linkedin && <LinkedInLink href={linkedin} />}
    </>
  );
};

const RABBITMQ_PRS = "https://github.com/rabbitmq/rabbitmq-java-client/pulls?q=is%3Apr+author%3AUmerQureshi21";

export const STOPS: Stop[] = [
  {
    id: "about",
    name: "About",
    ...fromImage(345, 270),
    media: { kind: "image", src: "/headshot.jpg", position: "center 30%" },
    eyebrow: "Backend · Data · Cloud",
    title: "Umer Qureshi",
    body: (
      <p>
        I love building full-stack applications and AI agents. I'm quick to pick up the newest technologies, and I
        make a point of putting myself in uncomfortable situations, because that's where I grow the most.
      </p>
    ),
    footnote: "Toronto, Ontario",
  },
  {
    id: "education",
    name: "Education",
    ...fromImage(330, 118),
    media: { kind: "none" },
    title: "B.Sc. Computer Science",
    body: (
      <ul className="space-y-3 text-xl">
        <li>
          ML Research Assistant
          <Note>
            Helped develop an NBA injury prediction system using Python, SQL and Supabase, and built ETL pipelines
            that automate the processing of daily injury reports.
          </Note>
        </li>
        <li>
          CTO, McMaster Investments Club
          <Note>Full-stack development.</Note>
        </li>
      </ul>
    ),
    footnote: (
      <>
        McMaster University <Logo src="/logos/maclogo.png" bg="transparent" /> · Expected April 2029
      </>
    ),
  },
  {
    id: "work",
    name: "Work",
    ...fromImage(120, 150),
    media: { kind: "none" },
    body: (
      <ul className="space-y-3 text-xl">
        <li>
          SWE Intern · MPAC <Logo src="/logos/mpac_logo.jpeg" />
          {jobLinks("Municipal Property Assessment Corporation")}
          <Note>
            Developing backend services and ETL pipelines with Python, AWS (API Gateway, Lambda, SQS, S3) and
            PostgreSQL, including Docker and GitHub Actions workflows. Also building client-facing UI components in
            React/TypeScript, and creating skills that bring AI tools like Claude Code into the team's development
            workflow.
          </Note>
        </li>
        <li>
          Math Tutor · One Step Forward <Logo src="/logos/osftutors_logo.jpeg" />
          {jobLinks("One Step Forward")}
        </li>
        <li>
          Teaching Assistant · Morton Way PS <Logo src="/logos/morton-way.png" />
          {jobLinks("Morton Way Public School")}
        </li>
      </ul>
    ),
  },
  {
    id: "projects",
    name: "Projects",
    ...fromImage(440, 305),
    media: { kind: "none" },
    body: (
      <ul className="space-y-3 text-xl">
        <li>
          <b>TripSlice</b> <GitHubLink href={tripSlice.github!} />
          <LiveLink href={tripSlice.deployedLink!} />
          <Note>
            Upload videos from your vacation and get back a montage of the specific moments you want from each one.
          </Note>
        </li>
        <li>
          <b>KarahiHub</b> <GitHubLink href={karahiHub.github!} />
          <LiveLink href={karahiHub.deployedLink!} />
          <Note>Recipe-sharing app for Pakistani cuisine.</Note>
        </li>
      </ul>
    ),
  },
  {
    id: "opensource",
    name: "Open Source",
    ...fromImage(610, 170),
    media: { kind: "none" },
    body: (
      <ul className="space-y-3 text-xl">
        <li>
          <b>RabbitMQ Java Client</b> <Logo src="/journey/rabbitmq.svg" bg="transparent" />{" "}
          <GitHubLink href={RABBITMQ_PRS} />
          <Note>
            Shipped a feature that lets published messages have their user ID set automatically from the
            connection's username.
          </Note>
        </li>
      </ul>
    ),
  },
  {
    id: "contact",
    name: "Contact",
    ...fromImage(240, 345),
    media: { kind: "none" },
    title: "Let's connect!",
    body: (
      <>
        <p>Always happy to chat about projects, internships, or anything in between.</p>
        <div className="mt-6 -ml-[10px]">
          <IconWithPopupLabel
            links={[
              { label: "GitHub", href: "https://github.com/UmerQureshi21", type: "github" },
              { label: "LinkedIn", href: "https://linkedin.com/in/umerqureshi-m", type: "linkedin" },
              { label: "Email", href: "mailto:umerqis21@gmail.com", type: "email" },
              { label: "X", href: "https://x.com/qureshi2106", type: "x" },
            ]}
          />
        </div>
      </>
    ),
  },
];
