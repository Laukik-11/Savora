// One restaurant represents one physical outlet.
export type Restaurant = {
  id: string;
  name: string;
  type: string;
  cuisines: string[];
  location: {
    locality: string;
    city: string;
    address: string;
  };
  description: string;
};
