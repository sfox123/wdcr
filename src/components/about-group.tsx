import {
  Banknote,
  BellRing,
  type LucideIcon,
  MapPin,
  MessageCircle,
  Satellite,
  SatelliteDish,
  Smartphone,
  Sprout,
} from "lucide-react";

// The wording here follows the introduction Giriraj Amarnath shared with the
// team. An admin can replace the opening text from the Overview.
export const groupIntro =
  "We are a specialized team at the International Water Management Institute (IWMI), based at its global headquarters in Pelawatte, Battaramulla, Sri Lanka. Bridging IWMI’s Water Data Science and Water, Climate Change and Resilience strategic areas, we translate Earth observation, hydrological modeling and artificial intelligence into early warning systems and financed climate-adaptation frameworks.";

const pillars: Array<{
  title: string;
  line: string;
  icon: LucideIcon;
  tint: string;
}> = [
  {
    title: "Anticipatory action and disaster risk finance",
    line: "Moving from post-crisis relief to action before a disaster. Threshold-based early warnings are paired with index-based flood and drought insurance, cash transfers and national investment pipelines.",
    icon: BellRing,
    tint: "var(--tint-peach)",
  },
  {
    title: "Earth observation and hydrological modeling",
    line: "Combining satellite remote sensing, subseasonal-to-seasonal (S2S) climate forecasting and river basin digital twins to monitor slow- and rapid-onset extremes.",
    icon: Satellite,
    tint: "var(--tint-sky)",
  },
  {
    title: "Last-mile digital advisories",
    line: "Delivering localized, multilingual agro-advisories and bundled climate services directly to smallholder farmers to safeguard crop yields.",
    icon: Smartphone,
    tint: "var(--tint-mint)",
  },
];

const platforms: Array<{
  name: string;
  line: string;
  where: string;
  icon: LucideIcon;
  tint: string;
}> = [
  {
    name: "Drought Action Catalyst",
    line: "Country-led climate finance that turns National Adaptation Plans (NAPs) into bankable drought resilience pipelines, across monitoring, risk profiling and early action. Launched at UNCCD COP16, with national ownership transfer targeted by 2030.",
    where: "Global",
    icon: Banknote,
    tint: "var(--tint-peach)",
  },
  {
    name: "AWARE Platform",
    line: "Multi-hazard early warning and anticipatory action, linking weather forecasts to pre-agreed government protocols, SMS alerts and community-level trigger financing.",
    where:
      "Sri Lanka, Zambia, Senegal, and wider South Asia and Sub-Saharan Africa",
    icon: MessageCircle,
    tint: "var(--tint-coral)",
  },
  {
    name: "SADMS and MENAdrought",
    line: "Operational satellite-based drought monitoring and early warning portals that track vegetation stress, soil moisture and rainfall anomalies.",
    where:
      "South Asia (Sri Lanka, India, Nepal, Bangladesh, Pakistan) and MENA",
    icon: SatelliteDish,
    tint: "var(--tint-sky)",
  },
  {
    name: "SukhaRakshak AI",
    line: "A multilingual AI advisory system that brings drought intelligence and practical farming recommendations to last-mile rural users.",
    where: "South Asia (India and regional pilots)",
    icon: Sprout,
    tint: "var(--tint-mint)",
  },
];

/** What the group works on, where it sits in IWMI, and its platforms. */
export function AboutGroup() {
  return (
    <>
      <section
        aria-labelledby="what-we-do"
        className="rounded-3xl bg-[var(--surface)] p-6 sm:p-8"
      >
        <h2 id="what-we-do" className="heading text-xl font-semibold">
          What we work on
        </h2>
        <ul className="mt-5 grid gap-6 lg:grid-cols-3 lg:gap-8">
          {pillars.map(({ icon: Icon, ...pillar }) => (
            <li key={pillar.title}>
              <span
                className="grid h-12 w-12 place-items-center rounded-2xl"
                style={{ background: pillar.tint }}
              >
                <Icon size={24} aria-hidden="true" />
              </span>
              <h3 className="heading mt-3 font-semibold">{pillar.title}</h3>
              <p className="mt-1.5 text-sm leading-6 text-[var(--muted)]">
                {pillar.line}
              </p>
            </li>
          ))}
        </ul>
        <dl className="mt-7 grid gap-5 border-t border-[var(--line)] pt-6 text-sm leading-6 lg:grid-cols-3 lg:gap-8">
          <div>
            <dt className="font-semibold">Who leads us</dt>
            <dd className="mt-1 text-[var(--muted)]">
              <a
                href="https://www.iwmi.org/people/giriraj-amarnath/"
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-[var(--accent)] underline"
              >
                Dr. Giriraj Amarnath
              </a>
              , Research Group Leader for WDCR and Principal Researcher in
              Disaster Risk Management and Climate Resilience.
            </dd>
          </div>
          <div>
            <dt className="font-semibold">Where we sit in IWMI</dt>
            <dd className="mt-1 text-[var(--muted)]">
              In the Water Data Science portfolio, directed by Dr. Ian Overton,
              alongside Water Data Science for Action (WDSA) and Water Futures
              Data and Analytics (WFDA).
            </dd>
          </div>
          <div>
            <dt className="font-semibold">Our part in CGIAR</dt>
            <dd className="mt-1 text-[var(--muted)]">
              We anchor major programs including the CGIAR Climate Action
              Program (2025–2030) and the CGIAR Accelerator for Digital
              Transformation, and earlier initiatives such as ClimBeR.
            </dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="platforms">
        <h2 id="platforms" className="heading text-xl font-semibold">
          Our flagship platforms
        </h2>
        <ul className="mt-4 grid gap-4 md:grid-cols-2">
          {platforms.map(({ icon: Icon, ...platform }) => (
            <li
              key={platform.name}
              className="flex flex-col rounded-3xl p-6"
              style={{ background: platform.tint }}
            >
              <div className="flex items-center gap-3">
                <Icon size={26} className="shrink-0" aria-hidden="true" />
                <h3 className="heading text-lg font-semibold">
                  {platform.name}
                </h3>
              </div>
              <p className="mt-3 mb-4 text-sm leading-6">{platform.line}</p>
              <p className="mt-auto flex items-start gap-2 text-sm font-semibold leading-6">
                <MapPin
                  size={16}
                  className="mt-1 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  <span className="sr-only">Where: </span>
                  {platform.where}
                </span>
              </p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
