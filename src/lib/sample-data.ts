import type { HubExport, Profile } from "./data";
import { addDays } from "./dates";
import { personKey } from "./people";
import type { SceneElement } from "./scene";

type Status = HubExport["tasks"][number]["status"];

/**
 * An invented team about four months into using the hub, for the sample page.
 * Every date is a number of days from today, so it never goes stale.
 */
export function sampleHub(today: string, you: string): HubExport {
  const at = (days: number) => addDays(today, days);
  const maya = "Maya Fernando";
  const arun = "Arun Pillai";
  const nadia = "Nadia Rahman";
  const tomas = "Tomas Rivera";
  const leena = "Leena Joshi";
  const kofi = "Kofi Mensah";

  const projects: HubExport["projects"] = [
    [
      "flood",
      "River Flood Alerts",
      "Early flood warnings for three river basins.",
      "Active",
      maya,
      -118,
      95,
      "Monthly",
      6,
    ],
    [
      "drought",
      "Drought Watch",
      "A monthly drought bulletin for farm advisers.",
      "Active",
      arun,
      -96,
      60,
      "Fortnightly",
      3,
    ],
    [
      "school",
      "Climate Data School",
      "Short courses on using open climate data.",
      "Active",
      you,
      -70,
      120,
      "Quarterly",
      41,
    ],
    [
      "wetland",
      "Wetland Mapping",
      "Seasonal wetland maps from satellite images.",
      "On hold",
      tomas,
      -60,
      150,
      "Monthly",
      24,
    ],
    [
      "rain",
      "Rain Gauge Review",
      "A check of rain gauge records and gaps.",
      "Completed",
      leena,
      -125,
      -20,
      "None",
      null,
    ],
    [
      "insure",
      "Crop Insurance Pilot",
      "Rainfall triggers for small farm insurance.",
      "Planned",
      kofi,
      18,
      200,
      "Quarterly",
      90,
    ],
  ].map(
    ([id, name, description, status, lead, start, end, reporting, next]) => ({
      id: String(id),
      name: String(name),
      description: String(description),
      status: String(status),
      lead: String(lead),
      start: at(Number(start)),
      end: at(Number(end)),
      reporting: String(reporting),
      nextReport: next === null ? "" : at(Number(next)),
    }),
  );

  const deliverables: HubExport["deliverables"] = (
    [
      ["flood", "Basin boundary dataset", "Data", kofi, -82, "Done", 100],
      ["flood", "Flood model, first version", "Model", arun, -35, "Done", 100],
      ["flood", "Alert dashboard", "Tool", you, 9, "In progress", 65],
      ["flood", "Mid-term report", "Report", maya, 4, "Ready for approval", 90],
      [
        "flood",
        "Community alert guide",
        "Training",
        nadia,
        40,
        "Not started",
        0,
      ],
      ["drought", "Soil moisture dataset", "Data", leena, -48, "Done", 100],
      ["drought", "Drought bulletin template", "Report", you, -22, "Done", 100],
      ["drought", "Bulletin website", "Tool", tomas, -3, "In progress", 80],
      ["drought", "Methods paper", "Journal article", arun, 52, "At risk", 35],
      ["school", "Course outline", "Training", nadia, -40, "Done", 100],
      ["school", "Python workbook", "Training", you, 15, "In progress", 45],
      ["school", "Trainer handbook", "Report", leena, 66, "Not started", 0],
      ["wetland", "Pilot wetland map", "Data", tomas, 70, "In progress", 25],
      ["rain", "Gauge quality report", "Report", leena, -28, "Done", 100],
      ["rain", "Clean rainfall archive", "Data", kofi, -21, "Done", 100],
    ] as const
  ).map(([project, title, type, owner, due, status, progress], index) => ({
    id: `d${index + 1}`,
    project,
    title,
    type,
    owner,
    due: at(due),
    status,
    progress,
    notes: "",
    createdAt: `${at(due - 60)}T04:00:00Z`,
  }));
  deliverables[2].notes =
    "Map, warning level and a seven-day outlook on one page. Keep it readable on a phone.";
  deliverables[8].notes =
    "Waiting on the second season of results before writing the discussion.";
  deliverables[10].notes =
    "Ten short exercises, each with real rainfall data and one chart.";

  const tasks: HubExport["tasks"] = (
    [
      ["flood", "Test alerts with two past floods", you, 3, "doing", 50],
      ["flood", "Agree warning levels with partners", maya, 8, "assigned", 0],
      ["flood", "Translate alert messages", nadia, 12, "blocked", 30],
      ["flood", "Fix slow map loading", you, -2, "doing", 70],
      ["flood", "Collect river level records", kofi, -64, "done", 100],
      ["flood", "Compare two flood models", arun, -45, "done", 100],
      ["drought", "Draft the January bulletin", leena, 5, "doing", 40],
      ["drought", "Check September soil data", leena, -75, "done", 100],
      ["drought", "Ask farm advisers for feedback", "", 14, "open", 0],
      ["drought", "Move website to final address", tomas, 2, "blocked", 60],
      ["school", "Record the first lesson", nadia, 6, "submitted", 95],
      ["school", "Review exercises 1 to 5", you, 1, "assigned", 0],
      ["school", "Book the training room", leena, -18, "done", 100],
      ["wetland", "Request new satellite images", tomas, 20, "assigned", 0],
      ["", "Prepare the team roundtable", you, -9, "done", 100],
      ["", "Update the shared contact list", "", 22, "open", 0],
      ["insure", "List possible pilot districts", kofi, 16, "doing", 20],
    ] as Array<[string, string, string, number, Status, number]>
  ).map(([project, title, owner, due, status, progress], index) => ({
    id: `t${index + 1}`,
    project,
    title,
    owner,
    due: at(due),
    status,
    progress,
  }));
  tasks[2].blockedReason = "Waiting for the translator to confirm dates";
  tasks[9].blockedReason = "IT has not approved the web address yet";
  tasks[3].notes =
    "The map loads every layer at once. Load only what is shown.";

  const meetings: HubExport["meetings"] = (
    [
      [
        -112,
        "River Flood Alerts kick-off",
        "Project meeting",
        "In person",
        maya,
        "flood",
        "Agreed the three basins and who leads each one.",
      ],
      [
        -91,
        "Drought Watch planning",
        "Project meeting",
        "Teams",
        arun,
        "drought",
        "The bulletin will be two pages, sent every month.",
      ],
      [
        -77,
        "Call with river authority",
        "External partner",
        "Zoom",
        maya,
        "flood",
        "They can share daily river levels from next month.",
      ],
      [
        -63,
        "Climate data workshop",
        "Workshop or event",
        "In person",
        nadia,
        "school",
        "Twenty people joined. Most want shorter exercises.",
      ],
      [
        -49,
        "Flood model review",
        "Project meeting",
        "Teams",
        you,
        "flood",
        "The model misses small streams. Arun will test finer data.",
      ],
      [
        -42,
        "Wetland mapping ideas",
        "Collaboration discussion",
        "Zoom",
        tomas,
        "wetland",
        "Start with one wetland before scaling up.",
      ],
      [
        -28,
        "Rain gauge results",
        "Project meeting",
        "Teams",
        leena,
        "rain",
        "Results accepted. The project can close.",
      ],
      [
        -21,
        "Farm adviser interviews",
        "External partner",
        "In person",
        leena,
        "drought",
        "Advisers want planting advice at the top of page one.",
      ],
      [
        -14,
        "Team roundtable",
        "Project meeting",
        "In person",
        you,
        "",
        "Two items are blocked. The website needs help from IT.",
      ],
      [
        -7,
        "Team roundtable",
        "Project meeting",
        "In person",
        maya,
        "",
        "Alert dashboard is on track. Mid-term report goes to approval.",
      ],
      [
        -5,
        "Insurance pilot introduction",
        "External partner",
        "Teams",
        kofi,
        "insure",
        "The partner will suggest districts by the end of the month.",
      ],
      [
        -1,
        "Dashboard walkthrough",
        "Project meeting",
        "Teams",
        you,
        "flood",
        "Make the warning colours clearer and add a legend.",
      ],
    ] as const
  ).map(([day, title, kind, source, authorName, project, summary], index) => ({
    id: `n${index + 1}`,
    project,
    title,
    kind,
    source,
    date: at(day),
    summary,
    authorName,
  }));

  const updates: HubExport["updates"] = [];
  const log = (
    target: { deliverable?: string; task?: string },
    entries: Array<
      [number, string, string, string, Array<{ name: string; url: string }>?]
    >,
  ) => {
    for (const [day, by, status, note, files] of entries) {
      updates.push({
        id: `u${updates.length + 1}`,
        deliverable: target.deliverable ?? "",
        task: target.task,
        project: "",
        by,
        date: at(day),
        createdAt: `${at(day)}T05:00:00Z`,
        note,
        progress: 0,
        status,
        files: files ?? [],
      });
    }
  };
  const file = (name: string) => [{ name, url: "https://example.org/sample" }];

  // Finished work was submitted and then approved by the project lead.
  for (const item of deliverables.filter(({ status }) => status === "Done")) {
    const lead = projects.find(({ id }) => id === item.project)?.lead ?? maya;
    const due = Math.round((Date.parse(item.due) - Date.parse(today)) / 864e5);
    log({ deliverable: item.id }, [
      [due - 30, item.owner, "Pending → Doing", ""],
      [
        due - 5,
        item.owner,
        "Doing → Submitted",
        "Ready for review.",
        file(`${item.title}.pdf`),
      ],
      [due - 2, lead, "Submitted → Done", "Clear and complete, thank you."],
    ]);
  }
  log({ deliverable: "d3" }, [
    [-38, you, "Pending → Doing", "Started with the map page."],
    [
      -20,
      you,
      "",
      "First version is ready to try.",
      file("dashboard-draft.png"),
    ],
    [-8, maya, "", "Looks good. Please make the warning colours clearer."],
    [-1, you, "", "New colours added. The legend is next."],
  ]);
  log({ deliverable: "d4" }, [
    [-25, maya, "Pending → Doing", ""],
    [
      -2,
      maya,
      "Doing → Submitted",
      "All sections are complete.",
      file("mid-term-report.docx"),
    ],
  ]);
  log({ deliverable: "d8" }, [
    [-30, tomas, "Pending → Doing", ""],
    [-6, tomas, "", "Pages are ready. The web address is still missing."],
  ]);
  log({ deliverable: "d9" }, [
    [-19, arun, "", "The second season of data will arrive late."],
  ]);
  log({ deliverable: "d11" }, [
    [-26, you, "Pending → Doing", ""],
    [-4, you, "", "Exercises 1 to 5 are written.", file("workbook-part-1.pdf")],
  ]);
  log({ deliverable: "d13" }, [
    [-46, tomas, "", "Paused until new images are available."],
  ]);
  log({ task: "t1" }, [
    [-3, you, "Pending → Doing", "First flood matches well."],
  ]);
  log({ task: "t3" }, [
    [
      -6,
      nadia,
      "Doing → Blocked",
      "Waiting for the translator to confirm dates",
    ],
  ]);
  log({ task: "t4" }, [[-5, you, "Pending → Doing", ""]]);
  log({ task: "t10" }, [
    [-10, tomas, "Doing → Blocked", "IT has not approved the web address yet"],
  ]);
  log({ task: "t11" }, [
    [
      -1,
      nadia,
      "Doing → Submitted",
      "Recorded and edited.",
      file("lesson-1.mp4"),
    ],
  ]);

  // Each update moves the work on a little, ending at today's figure.
  for (const [key, list] of [
    ["deliverable", deliverables],
    ["task", tasks],
  ] as const) {
    for (const item of list) {
      const own = updates.filter((update) => update[key] === item.id);
      for (const [index, update] of own.entries())
        update.progress =
          Math.round(((item.progress ?? 0) * (index + 1)) / own.length / 5) * 5;
    }
  }

  const details: Record<string, Partial<HubExport["projects"][number]>> = {
    flood: {
      category: "Risks",
      subcategory: "Floods",
      countries: ["Sri Lanka", "India", "Bangladesh"],
      coLead: arun,
      members: [arun, kofi, nadia, you],
      donor: "Sample Climate Fund",
      budget: "USD 240,000",
      location: "Three river basins",
      partners: ["River Authority", "Weather Office"],
      consultants: ["Translation consultant"],
      outputs: ["Alert dashboard in daily use", "Two trained district teams"],
      impact:
        "People living near the rivers get a warning at least two days before a flood.",
      impactProgress: 10,
    },
    drought: {
      category: "Risks",
      subcategory: "Drought",
      countries: ["Sri Lanka"],
      members: [leena, tomas, you],
      donor: "Green Futures Trust",
      budget: "USD 120,000",
      location: "Dry zone",
      partners: ["Farm Advisory Service"],
      outputs: ["Monthly bulletin"],
      impact: "Farm advisers use the bulletin when they plan planting.",
      impactProgress: 25,
    },
    school: {
      category: "Education",
      subcategory: "Capacity building",
      countries: ["Nepal", "Ghana"],
      members: [nadia, leena],
      donor: "Sample Climate Fund",
      budget: "USD 60,000",
      location: "Online",
    },
    wetland: {
      category: "Environment",
      subcategory: "Wetlands",
      countries: ["Kenya"],
      members: [kofi],
      location: "North coast",
      budget: "USD 80,000",
    },
    rain: {
      category: "Innovation & Technology",
      subcategory: "Datasets",
      countries: ["Sri Lanka"],
      members: [kofi],
      location: "Whole country",
    },
    insure: {
      category: "Risks",
      subcategory: "Index-based insurance",
      countries: ["Mozambique", "Zambia"],
      members: [arun],
      donor: "Green Futures Trust",
      partners: ["Sample Insurance Company"],
    },
  };
  for (const project of projects) Object.assign(project, details[project.id]);
  deliverables[2].budget = "USD 100,000";
  deliverables[3].budget = "USD 40,000";
  deliverables[7].budget = "USD 35,000";
  const steps: Array<[string, string[]]> = [
    ["d3", ["t1", "t2", "t4"]],
    ["d5", ["t3"]],
    ["d2", ["t5", "t6"]],
    ["d8", ["t10"]],
    ["d1", []],
    ["d12", ["t11", "t13"]],
    ["d11", ["t12"]],
    ["d13", ["t14"]],
  ];
  for (const [deliverable, ids] of steps)
    for (const task of tasks)
      if (ids.includes(task.id)) task.deliverable = deliverable;
  tasks[0].helpers = [arun];
  tasks[1].helpers = [kofi, you];
  tasks[6].helpers = [you];
  meetings[11].body =
    "We opened the dashboard on the big screen.\nThe orange and red are too close together.\nMaya asked for a legend next to the map.\nWe agreed to try new colours before the next meeting.";

  const sessionInfo = (day: number) => ({
    by: maya,
    byEmail: "",
    createdAt: `${at(day)}T05:00:00Z`,
    updatedAt: `${at(day)}T06:00:00Z`,
  });
  const time = (
    person: string,
    title: string,
    rows: Array<[string, number]>,
  ): Profile => ({
    person: personKey(person),
    title,
    time: rows.map(([project, days]) =>
      projects.some(({ id }) => id === project)
        ? { project, label: "", days }
        : { project: "", label: project, days },
    ),
    updatedAt: `${at(-7)}T05:00:00Z`,
    updatedBy: person,
  });

  return {
    sessions: [
      {
        id: "s1",
        title: "How do we reach people without a smartphone?",
        project: "flood",
        people: [maya, nadia, kofi, you],
        ...sessionInfo(-6),
      },
      {
        id: "s2",
        title: "What should the next training cover?",
        project: "school",
        people: [nadia, leena],
        ...sessionInfo(-24),
      },
    ],
    profiles: [
      time(you, "Researcher", [
        ["flood", 80],
        ["drought", 40],
        ["school", 50],
        ["rain", 5],
        ["insure", 10],
        ["Team support", 20],
      ]),
      time(maya, "Programme lead", [
        ["flood", 110],
        ["Management", 80],
      ]),
      time(arun, "Hydrologist", [
        ["drought", 130],
        ["flood", 70],
        ["insure", 40],
      ]),
      time(nadia, "Training specialist", [
        ["school", 150],
        ["flood", 70],
      ]),
      time(tomas, "Remote sensing analyst", [
        ["wetland", 90],
        ["drought", 90],
      ]),
      time(leena, "Data scientist", [
        ["drought", 130],
        ["school", 90],
      ]),
    ],
    articles: (
      [
        [
          "Flood warnings that reach everyone",
          "Sample Journal of Water",
          you,
          [maya, "Outside Author"],
          18,
          "Internal review",
          [arun, nadia],
          "flood",
        ],
        [
          "Two seasons of drought bulletins",
          "Journal of Sample Climate",
          arun,
          [leena, you],
          -4,
          "Writing",
          [],
          "drought",
        ],
        [
          "Teaching with open rainfall data",
          "Education Samples",
          nadia,
          [you],
          46,
          "Idea",
          [],
          "school",
        ],
        [
          "Gaps in rain gauge records",
          "Sample Data Letters",
          leena,
          [kofi],
          -30,
          "Published",
          [tomas],
          "rain",
        ],
      ] as Array<
        [string, string, string, string[], number, string, string[], string]
      >
    ).map(
      (
        [title, journal, lead, coAuthors, due, stage, reviewers, project],
        index,
      ) => ({
        id: `a${index + 1}`,
        title,
        journal,
        lead,
        coAuthors,
        deadline: at(due),
        stage,
        link: index === 2 ? "" : "https://example.org/sample",
        reviewers,
        project,
        notes: "",
        updatedBy: lead,
        by: lead,
        byEmail: "",
        createdAt: `${at(-40)}T05:00:00Z`,
        updatedAt: `${at(-3)}T05:00:00Z`,
      }),
    ),
    partners: (
      [
        [
          "Sample Contact",
          "River Authority",
          "Hydrology",
          "Director",
          "Sri Lanka",
          "flood",
        ],
        ["", "Weather Office", "Forecasting", "", "India", "flood"],
        [
          "Another Contact",
          "Sample University",
          "Geography",
          "Lecturer",
          "Ghana",
          "school",
        ],
      ] as const
    ).map(
      ([name, organisation, department, role, country, project], index) => ({
        id: `pa${index + 1}`,
        name,
        organisation,
        department,
        role,
        country,
        email: name ? `contact${index + 1}@example.org` : "",
        phone: "",
        link: "https://example.org",
        projects: [project],
        notes: "",
        updatedBy: maya,
        by: maya,
        byEmail: "",
        createdAt: `${at(-60)}T05:00:00Z`,
        updatedAt: `${at(-20)}T05:00:00Z`,
      }),
    ),
    exportedOn: today,
    config: { team: { members: [you, maya, arun, nadia, tomas, leena, kofi] } },
    projects,
    deliverables,
    updates,
    meetings,
    tasks,
    approvals: [],
    events: (
      [
        [
          12,
          14,
          "Regional Water Forum",
          "Conference",
          "Colombo",
          "flood",
          [you, maya],
          "Our talk on flood alerts is on the second day.",
        ],
        [
          25,
          25,
          "Farm adviser workshop",
          "Workshop",
          "Kandy",
          "drought",
          [arun, leena],
          "Test the new bulletin layout with ten advisers.",
        ],
        [
          -1,
          1,
          "Open data training",
          "Training",
          "Online",
          "school",
          [nadia],
          "Three short sessions, one each morning.",
        ],
        [
          44,
          46,
          "Remote Sensing Days",
          "Conference",
          "Nairobi",
          "wetland",
          [tomas, kofi],
          "",
        ],
      ] as Array<
        [number, number, string, string, string, string, string[], string]
      >
    ).map(
      ([start, end, title, kind, place, project, people, notes], index) => ({
        id: `e${index + 1}`,
        title,
        kind,
        start: at(start),
        end: at(end),
        place,
        link: "",
        project,
        people,
        notes,
        by: maya,
        byEmail: "",
      }),
    ),
    ideas: (
      [
        [
          "Send flood alerts by voice message for people who cannot read them",
          "yellow",
          32,
          40,
          maya,
          4,
        ],
        ["Ask schools to host rain gauges", "yellow", 262, 64, leena, 2],
        ["One shared legend for all our maps", "blue", 560, 40, you, 3],
        ["Short video for each finished project", "pink", 800, 88, nadia, 1],
        [
          "Compare our drought index with farmer diaries",
          "green",
          48,
          270,
          arun,
          5,
        ],
        [
          "Monthly lunch talk: one person, one map",
          "purple",
          540,
          280,
          kofi,
          2,
        ],
        ["Reuse the flood dashboard for wetlands", "blue", 780, 310, tomas, 0],
      ] as Array<[string, string, number, number, string, number]>
    ).map(([text, color, x, y, by, likes], index) => ({
      id: `i${index + 1}`,
      text,
      color,
      x,
      y,
      likes: Object.fromEntries(
        [maya, arun, nadia, tomas, leena, kofi]
          .filter((name) => name !== by)
          .slice(0, likes)
          .map((name) => [personKey(name), true]),
      ),
      by,
      byEmail: "",
      createdAt: `${at(-30 + index * 4)}T05:00:00Z`,
    })),
    summaries: [
      {
        id: "project-flood",
        text: "Progress: The basin dataset and first flood model are done. The alert dashboard is at 65% and has new warning colours.\n\nNeeds attention: The mid-term report is waiting for approval. Translation of the alert messages is blocked until the translator confirms dates. The map loading fix is overdue.\n\nNext: Approve the report, test alerts with two past floods, and agree warning levels with partners.",
      },
      {
        id: `person-${personKey(nadia)}`,
        text: "Progress: The first lesson is recorded and waiting for approval. The course outline is done.\n\nNeeds attention: Translating the alert messages is blocked until the translator confirms dates.\n\nNext: The community alert guide has not started and is due in about six weeks.",
      },
    ].map((item) => ({
      ...item,
      createdAt: `${at(-1)}T05:00:00Z`,
      by: you,
    })),
  };
}

/** What is drawn on the first sample brainstorm. */
export function sampleScene(): SceneElement[] {
  const notes: Array<[string, string, number, number]> = [
    ["Voice calls in\nlocal languages\n\nNadia Rahman", "#ffe69a", 0, 0],
    ["Loudspeakers at\ntemples and schools\n\nKofi Mensah", "#cdeedd", 230, 0],
    ["One volunteer per street\n\nMaya Fernando", "#f9d5f0", 460, 0],
    ["Who pays for the calls?\n\nLeena Joshi", "#c3edf7", 115, 230],
  ];
  return notes.flatMap(([text, color, x, y], index) => {
    const base = {
      version: 1,
      versionNonce: 1,
      updated: 1,
      isDeleted: false,
      width: 200,
      height: 150,
      opacity: 100,
      angle: 0,
      groupIds: [],
    };
    return [
      {
        ...base,
        id: `paper-${index}`,
        type: "rectangle" as const,
        index: `a${index * 2}`,
        x,
        y,
        backgroundColor: color,
        strokeColor: "transparent",
        fillStyle: "solid",
        roughness: 0,
        roundness: { type: 3 },
        boundElements: [{ id: `words-${index}`, type: "text" }],
      },
      {
        ...base,
        id: `words-${index}`,
        type: "text" as const,
        index: `a${index * 2 + 1}`,
        x: x + 5,
        y: y + 25,
        width: 190,
        height: 100,
        text,
        originalText: text,
        fontSize: 16,
        fontFamily: 6,
        lineHeight: 1.25,
        textAlign: "center",
        verticalAlign: "middle",
        strokeColor: "#14282a",
        backgroundColor: "transparent",
        containerId: `paper-${index}`,
        autoResize: true,
      },
    ];
  });
}
