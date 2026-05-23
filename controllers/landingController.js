const School = require('../models/School');
const Event = require('../models/Event');

exports.index = async (req, res) => {
  const school = await School.findOne();
  const events = await Event.find().sort({ date: -1 });
  res.render('landing/index', { school, events });
};