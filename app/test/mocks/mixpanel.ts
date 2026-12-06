export class Mixpanel {
  init = jest.fn(async () => {});
  identify = jest.fn(async () => {});
  track = jest.fn();
  reset = jest.fn();
  getPeople = jest.fn(() => ({
    set: jest.fn(),
  }));
}
