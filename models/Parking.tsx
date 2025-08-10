interface ParkingResponse {
  code: number;
  status: string;
  data: ParkingData[];
}

interface SingleParkingResponse {
  code: number;
  status: string;
  data: ParkingData;
}

interface ParkingData {
  id: string;
  name: string;
  website: string;
  parking_total: number;
  parking_free: number;
  parking_type: string;
  state: string;
  address: {
    id: number
    latitude: number;
    longitude: number;
  };
}

interface CapacityResponse {
  code: number;
  status: string;
  data: {
    parking_free: number;
  };
}

