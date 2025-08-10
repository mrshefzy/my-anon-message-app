const express = require('express');
const mongoose = require('mongoose');
const app = express();
const port = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

const dbURI = process.env.MONGO_URI;

mongoose.connect(dbURI)
  .then(() => console.log('MongoDB Connected...'))
  .catch(err => console.log(err));

const UserSchema = new mongoose.Schema({ username: { type: String, required: true, unique: true } });
const User = mongoose.model('User', UserSchema);

const MessageSchema = new mongoose.Schema({
  content: { type: String, required: true },
  targetUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdAt: { type: Date, default: Date.now }
});
const Message = mongoose.model('Message', MessageSchema);

app.get('/', (req, res) => res.render('index'));

app.post('/create', async (req, res) => {
  try {
    let user = await User.findOne({ username: req.body.username });
    if (!user) {
      user = new User({ username: req.body.username });
      await user.save();
    }
    res.redirect(`/${user.username}`);
  } catch (e) { res.status(500).send('Error creating user.'); }
});

app.get('/:username', async (req, res) => {
  try {
    const user = await User.findOne({ username: req.params.username });
    if (!user) return res.render('404');
    const messages = await Message.find({ targetUser: user._id }).sort({ createdAt: -1 });
    const fullUrl = `${req.protocol}://${req.get('host')}`;
    res.render('inbox', { user, messages, fullUrl });
  } catch (e) { res.render('404'); }
});

app.get('/m/:username', async (req, res) => {
  try {
    const user = await User.findOne({ username: req.params.username });
    if (!user) return res.render('404');
    res.render('message', { username: user.username });
  } catch (e) { res.render('404'); }
});

app.post('/m/:username', async (req, res) => {
  try {
    const user = await User.findOne({ username: req.params.username });
    if (!user) return res.render('404');
    const newMessage = new Message({ content: req.body.message, targetUser: user._id });
    await newMessage.save();
    res.render('success');
  } catch (e) { res.status(500).send('Error sending message'); }
});

app.listen(port, () => console.log(`Server running on port ${port}`));
