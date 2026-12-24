type TSection = {
  p: string;
  h2: string;
  content?: string;
};

type TConfig = {
  html: {
    title: string;
    fullName: string;
    email: string;
    resumeUrl: string;
  };
  hero: {
    name: string;
    p: string[];
  };
  contact: {
    form: {
      name: {
        span: string;
        placeholder: string;
      };
      email: {
        span: string;
        placeholder: string;
      };
      message: {
        span: string;
        placeholder: string;
      };
    };
  } & TSection;
  sections: {
    about: Required<TSection>;
    tech: Required<TSection>;
    works: Required<TSection>;
  };
};

export const CGPA = "9.41";

export const config: TConfig = {
  html: {
    title: "Raghvendra Singh — Full-Stack & AI Engineer",
    fullName: "Raghvendra Singh",
    email: "raghvendrasingh1811@gmail.com",
    resumeUrl: "/resume.pdf",
  },
  hero: {
    name: "Raghvendra Singh",
    p: [
      "Full-Stack & Agentic AI Engineer",
      "Building 3D web experiences & LLM-powered systems",
    ],
  },
  contact: {
    p: "Orbital Beacon • Open to\nOpportunities",
    h2: "Contact.",
    form: {
      name: {
        span: "Your Name",
        placeholder: "What's your name?",
      },
      email: { span: "Your Email", placeholder: "What's your email?" },
      message: {
        span: "Your Message",
        placeholder: "Tell me about your team, project, or idea...",
      },
    },
  },
  sections: {
    about: {
      p: "Stage 01 • Introduction",
      h2: "Overview.",
      content: `I'm a B.Tech Computer Science & Engineering student at IIIT Bhubaneswar (${CGPA} CGPA) with strong foundations in Data Structures & Algorithms, C++17 systems programming, and full-stack TypeScript/Python development.

I contribute actively to open-source Django and full-stack codebases including Learning Unlimited's ESP-Website and Oppia, while shipping production AI applications powered by FastAPI, Next.js, Supabase, and semantic NLP pipelines.

From zero-dependency POSIX terminal editors in C++17 to interactive 3D WebGL experiences, I focus on building clean, resilient, and fast engineering systems.`,
    },
    tech: {
      p: "Stage 02 • Technical Arsenal",
      h2: "Tech Constellation.",
      content:
        "An interactive 3D constellation of the core languages, frameworks, and infrastructure powering this portfolio. Hover or select any orbiting node to inspect its role and jump to the live apps it drives.",
    },
    works: {
      p: "Stage 03 • Live App Arcade",
      h2: "Projects.",
      content:
        "Each project below links directly to its live deployment or GitHub repository and includes an interactive architecture breakdown covering system design and data flow.",
    },
  },
};
