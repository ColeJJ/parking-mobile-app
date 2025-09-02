interface User {
  id: number;
  name: string;
  username: string;
  email: string;
}

interface UserResponse {
  code: number;
  status: string;
  data: User;
}
