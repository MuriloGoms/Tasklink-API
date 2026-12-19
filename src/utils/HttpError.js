// Erro com status HTTP: o errorHandler transforma em { message } com o status certo
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
