export class ApiResponse<T = unknown> {
  public readonly success: boolean;
  public readonly message: string;
  public readonly data: T;

  constructor(message = 'Operation successful', data: T) {
    this.success = true;
    this.message = message;
    this.data = data;
  }
}
