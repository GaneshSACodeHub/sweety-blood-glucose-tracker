const readingService = require('../services/reading.service');
const AppError = require('../utils/AppError');
const { validateReading } = require('../validators/reading.validator');
const { parseListQuery } = require('../validators/query.validator');
const { todayIn } = require('../utils/dates');
const { env } = require('../config/env');

const parseId = (raw) => {
  if (!/^\d+$/.test(raw)) throw AppError.notFound('Reading not found.');
  return Number(raw);
};

const validateBody = (body) => {
  const { errors, data } = validateReading(body, { today: todayIn(env.appTimezone) });
  if (!data) throw AppError.validation(errors);
  return data;
};

async function list(req, res) {
  res.json(await readingService.list(req.user.id, parseListQuery(req.query)));
}

async function getOne(req, res) {
  res.json({ data: await readingService.getById(req.user.id, parseId(req.params.id)) });
}

async function create(req, res) {
  const reading = await readingService.create(req.user.id, validateBody(req.body));
  res.status(201).json({ data: reading });
}

async function update(req, res) {
  const id = parseId(req.params.id);
  const reading = await readingService.update(req.user.id, id, validateBody(req.body));
  res.json({ data: reading });
}

async function remove(req, res) {
  await readingService.remove(req.user.id, parseId(req.params.id));
  res.status(204).end();
}

module.exports = { list, getOne, create, update, remove };
