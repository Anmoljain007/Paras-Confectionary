export function sendData(response, data, status = 200) {
  response.status(status).json({ data });
}
