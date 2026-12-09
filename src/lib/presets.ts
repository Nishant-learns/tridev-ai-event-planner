import type { EventBrief } from "./schema.ts";

export const EVENT_TYPE_OPTIONS = [
  "College Fest",
  "Tech Fest",
  "Hackathon",
  "Workshop",
  "Conference",
  "Birthday Party",
  "Wedding",
  "Cultural Event",
  "Community Meetup",
  "Custom",
] as const;

export interface BriefPreset {
  id: string;
  label: string;
  brief: EventBrief;
}

export const BRIEF_PRESETS: BriefPreset[] = [
  {
    id: "tech-fest",
    label: "College Tech Fest (₹50k · 300)",
    brief: {
      eventTitle: "Annual Tech Fest 2027",
      eventType: "College Fest",
      date: "2027-01-20",
      startTime: "09:00",
      endTime: "17:30",
      timezone: "Asia/Kolkata",
      budgetAmount: 50000,
      currency: "INR",
      expectedGuests: 300,
      cityOrLocation: "Pune Campus",
      venueCapacity: 350,
      venueMode: "indoor",
      audienceProfile: "Engineering students & faculty",
      specialConstraints: "Main Auditorium + 2 lab rooms; afternoon keynote",
      customFields: [
        {
          id: "cf-prizes",
          label: "Prize Distribution",
          type: "group",
          value: "",
          children: [
            { id: "cf-p1", label: "First Prize", type: "currency", value: 12000 },
            { id: "cf-p2", label: "Second Prize", type: "currency", value: 7000 },
            { id: "cf-p3", label: "Third Prize", type: "currency", value: 4000 },
          ],
        },
        {
          id: "cf-volunteers",
          label: "Volunteer Count",
          type: "number",
          value: 18,
        },
      ],
    },
  },
  {
    id: "ai-workshop",
    label: "AI Hands-on Workshop (₹25k · 80)",
    brief: {
      eventTitle: "Build With Agents Bootcamp",
      eventType: "Workshop",
      date: "2026-12-22",
      startTime: "10:00",
      endTime: "16:30",
      timezone: "Asia/Kolkata",
      budgetAmount: 25000,
      currency: "INR",
      expectedGuests: 80,
      cityOrLocation: "Seminar Hall B",
      venueCapacity: 100,
      venueMode: "indoor",
      audienceProfile: "Developers & beginners bringing laptops",
      specialConstraints: "Needs high-density Wi-Fi & power strips per row",
      customFields: [
        { id: "cf-wifi", label: "Backup 5G Hotspot Routers", type: "number", value: 3 },
      ],
    },
  },
  {
    id: "birthday-party",
    label: "Rooftop Birthday (₹18k · 40)",
    brief: {
      eventTitle: "Aarav's 21st Rooftop Evening",
      eventType: "Birthday Party",
      date: "2026-12-18",
      startTime: "18:30",
      endTime: "22:30",
      timezone: "Asia/Kolkata",
      budgetAmount: 18000,
      currency: "INR",
      expectedGuests: 40,
      cityOrLocation: "",
      venueCapacity: undefined,
      venueMode: "outdoor",
      audienceProfile: "Friends and family",
      specialConstraints: "Acoustic music, cake cutting at 20:30",
      customFields: [],
    },
  },
];
