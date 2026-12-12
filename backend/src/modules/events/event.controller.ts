/** HTTP layer for events: validate input, call the service, shape the response. */
import type { Request, Response } from 'express';
import { parseIdParam, parseOrThrow } from '../../lib/validation.js';
import {
  addSeatsSchema,
  createEventSchema,
  searchEventsSchema,
  updateEventSchema,
} from './event.schemas.js';
import * as eventService from './event.service.js';

const parseEventId = (req: Request) => parseIdParam(req.params.id, eventService.eventNotFound);

export async function listEventsHandler(_req: Request, res: Response): Promise<void> {
  res.json(await eventService.listUpcomingEvents());
}

export async function searchEventsHandler(req: Request, res: Response): Promise<void> {
  const query = parseOrThrow(searchEventsSchema, req.query);
  res.json(await eventService.searchUpcomingEvents(query));
}

export async function createEventHandler(req: Request, res: Response): Promise<void> {
  const input = parseOrThrow(createEventSchema, req.body);
  res.status(201).json(await eventService.createEvent(input));
}

export async function updateEventHandler(req: Request, res: Response): Promise<void> {
  const id = parseEventId(req);
  const input = parseOrThrow(updateEventSchema, req.body);
  res.json(await eventService.updateEvent(id, input));
}

export async function deleteEventHandler(req: Request, res: Response): Promise<void> {
  await eventService.deleteEvent(parseEventId(req));
  res.status(204).end();
}

export async function addSeatsHandler(req: Request, res: Response): Promise<void> {
  const id = parseEventId(req);
  const { seats } = parseOrThrow(addSeatsSchema, req.body);
  res.json(await eventService.addSeats(id, seats));
}
