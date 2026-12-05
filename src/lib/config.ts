export const APP_NAME = "FRESIQ";
export const APP_TAGLINE = "Fresh groceries. Smarter living.";

export const ORDER_SIM_SECONDS = Number(process.env.ORDER_SIM_SECONDS ?? 30);

export const LOCATION_COOKIE = "fq_loc";

export interface DemoLocation {
  label: string;
  city: string;
  state: string;
  country: string;
  lat: number;
  lng: number;
}

export const DEMO_LOCATIONS: DemoLocation[] = [
  {
    label: "Mysuru, Karnataka (Demo)",
    city: "Mysuru",
    state: "Karnataka",
    country: "India",
    lat: 12.2958,
    lng: 76.6394,
  },
];
