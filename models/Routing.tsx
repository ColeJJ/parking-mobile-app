interface RouteResponse {
  features: Array<{
    geometry: {
      coordinates: number[][];
    };
    properties: {
      summary: {
        distance: number;
        duration: number;
      };
    };
  }>;
}
