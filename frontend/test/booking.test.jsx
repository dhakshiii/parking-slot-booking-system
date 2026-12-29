import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import BookingForm from '../src/BookingForm.jsx';
import App from '../src/App.jsx';
import { hours, nextStart, plateNumber, shift, validWindow } from '../src/rules.js';

const slot = { code: 'A03', category: 'Standard', hourlyRate: 40, available: true };
const start = nextStart();
const end = shift(start, 90);

test('rejects an invalid plate and calculates a two-hour charge for 90 minutes', () => {
  const book = jest.fn();
  render(<BookingForm slot={slot} start={start} end={end} minutes={90} onSubmit={book}/>);
  expect(screen.getByText('₹80')).toBeTruthy();
  const input = screen.getByLabelText('Vehicle number');
  const submit = screen.getByRole('button', { name: /Reserve A03/ });
  fireEvent.change(input, { target: { value: 'ABC' } });
  fireEvent.click(submit);
  expect(book).not.toHaveBeenCalled();
  expect(screen.getByRole('alert').textContent).toMatch(/plate/);
  fireEvent.change(input, { target: { value: 'tn 00-ab 1234' } });
  fireEvent.click(submit);
  expect(book).toHaveBeenCalledWith({ slot: 'A03', vehicle: 'TN00AB1234', start, end });
});

test('validates time windows, midnight rollover and started hours', () => {
  expect(shift('2026-12-31T23:30', 90)).toBe('2027-01-01T01:00');
  expect(validWindow(shift(start, -60), 120)).toBe(false);
  expect(validWindow(start, 0)).toBe(false);
  expect(validWindow(start, 721)).toBe(false);
  expect(validWindow(start, 60)).toBe(true);
  expect([1, 60, 61, 120].map(hours)).toEqual([1, 1, 2, 2]);
  expect(plateNumber('24 BH 0001 AA')).toBe('24BH0001AA');
});

const reply = (data, status = 200) => Promise.resolve({
  ok: status < 400, status, json: async () => data
});
afterEach(() => { delete global.fetch; });

test('a conflict refreshes availability and disables the occupied space', async () => {
  global.fetch = jest.fn()
    .mockImplementationOnce(() => reply([slot]))
    .mockImplementationOnce(() => reply({ message: 'Space just taken.' }, 409))
    .mockImplementationOnce(() => reply([{ ...slot, available: false }]));
  render(<App/>);
  await screen.findByText('A03', { selector: 'strong' });
  fireEvent.change(screen.getByLabelText('Vehicle number'), { target: { value: 'TN00AB1234' } });
  fireEvent.click(screen.getByRole('button', { name: /Reserve A03/ }));
  expect((await screen.findByRole('alert')).textContent).toContain('Space just taken');
  await waitFor(() => expect(screen.getByLabelText('A03 Standard occupied').disabled).toBe(true));
});

test('a driver can reserve and cancel from My bookings', async () => {
  const ticket = { id: 'test-01', slot: 'A03', vehicle: 'TN00AB1234', start, end, total: 80 };
  global.fetch = jest.fn()
    .mockImplementationOnce(() => reply([slot]))
    .mockImplementationOnce(() => reply(ticket, 201))
    .mockImplementationOnce(() => reply([ticket]))
    .mockImplementationOnce(() => reply(null, 204))
    .mockImplementationOnce(() => reply([{ ...ticket, cancelled: true }]));
  render(<App/>);
  await screen.findByText('A03', { selector: 'strong' });
  fireEvent.change(screen.getByLabelText('Vehicle number'), { target: { value: ticket.vehicle } });
  fireEvent.click(screen.getByRole('button', { name: /Reserve A03/ }));
  fireEvent.click(await screen.findByText('Cancel booking'));
  fireEvent.click(screen.getByText('Confirm cancellation'));
  expect(await screen.findByText('Cancelled')).toBeTruthy();
  expect(global.fetch.mock.calls[3][0]).toEqual('/api/bookings/test-01');
  expect(global.fetch.mock.calls[3][1].method).toBe('DELETE');
});
