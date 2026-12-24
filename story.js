// The spoken story. Each line is one caption; after "|" comes how to say it, where that differs.
// After changing any words, run tools/voice.py to record them again. {n} becomes the number of zeros in the current word.
const STORY = [
  {"id": "hello", "t": "Look closer", "say": [
    "There it is. Your word, drawn by a single line of mathematics.",
    "Look at the edge. The closer you get, the more there is.",
    "Nobody drew those edges. Zoom in on any one of them and you’ll find spirals, lightning and tiny worlds, and it never runs out.",
    "Each one is a real, complete Mandelbrot set, bent to fit your word.",
    "Let me tell you where it comes from. It starts with a soldier in a hospital bed."]},
  {"id": "julia", "t": "Paris, 1918", "say": [
    "In the First World War, a young French mathematician named Gaston Julia was shot in the face and lost his nose.|In the First World War, a young French mathematician named Gaston Julia, was shot in the face, and lost his nose.",
    "Between operations, often from his hospital bed, he kept working on one strange question.",
    "Take a number. Put it through a rule. Take the answer, and put it through the same rule again. What happens if you never stop?",
    "He showed that the answer hides shapes like these, endlessly crinkled. We call them Julia sets.",
    "He won a grand prize for it in 1918. His rival Pierre Fatou found much of the same, on his own.|He won a grand prize for it in nineteen eighteen. His rival, Pierre Fah-too, found much of the same, on his own.",
    "But neither of them could see these pictures. There were no computers. They had to imagine them."]},
  {"id": "mandel", "t": "Sixty years later", "say": [
    "The idea was mostly forgotten for about sixty years. Then came computers.",
    "In 1978 two mathematicians, Robert Brooks and Peter Matelski, printed this shape out of little stars.|In nineteen seventy eight, two mathematicians, Robert Brooks and Peter Matelski, printed this shape out of little stars.",
    "In 1980 Benoit Mandelbrot, who worked at IBM, saw it too, and he kept zooming in.|In nineteen eighty, Ben-wah Mandelbrot, who worked at I B M, saw it too, and he kept zooming in.",
    "It’s a map of every Julia set at once. Each point on it stands for a different one.",
    "Two more mathematicians, Adrien Douady and John Hubbard, proved it is all one connected piece, and named it the Mandelbrot set.|Two more mathematicians, Adrian Doo-ah-dee and John Hubbard, proved it is all one connected piece, and named it the Mandelbrot set."]},
  {"id": "rule", "t": "The whole rule", "say": [
    "Here’s the wild part. The whole thing comes from one tiny rule.",
    "Start at zero. Square it, and add a number called k. Then do it again, and again.|Start at zero. Square it, and add a number called kay. Then do it again, and again.",
    "If k is one, you get 1, 2, 5, 26, 677. It explodes.|If kay is one, you get one, two, five, twenty six, six hundred and seventy seven. It explodes.",
    "If k is minus one, you get minus one, zero, minus one, zero, forever. It’s trapped.|If kay is minus one, you get minus one, zero, minus one, zero, forever. It’s trapped.",
    "Trapped numbers are the dark part. The glowing colours show how fast all the others escape."]},
  {"id": "plane", "t": "Every point is a number", "say": [
    "But numbers sit on a line. So how do they make a picture?",
    "With complex numbers. They have two parts: how far across, and how far up.",
    "The upward direction is called i, and multiplying by i is just a quarter turn.|The upward direction is called eye, and multiplying by eye is just a quarter turn.",
    "So squaring a number doesn’t only make it bigger or smaller. It spins it around.",
    "That spin, repeated over and over, is what winds everything into spirals."]},
  {"id": "sea", "t": "Back to where we were", "say": [
    "Let’s fly in. This crack is called Seahorse Valley.",
    "None of this is stored anywhere. Your device is working out every dot, right now, from that one little rule.",
    "And if you keep going, you’ll find tiny copies of the whole set, hiding inside itself."]},
  {"id": "trace", "t": "So how does it spell?", "say": [
    "So here’s the trick behind this page. How do you make it spell something?",
    "Normally, every point on the screen goes straight into the rule as k.|Normally, every point on the screen goes straight into the rule, as kay.",
    "Instead, we bend the screen first. Every point goes through a formula, called f, and what comes out goes into the rule.|Instead, we bend the screen first. Every point goes through a formula, called eff, and what comes out, goes into the rule.",
    "If f knows the outline of your word, so will the fractal. Watch it being built.|If eff knows the outline of your word, so will the fractal. Watch it being built."]},
  {"id": "zeros", "t": "Plant {n} zeros just inside", "say": [
    "First, we plant dots just inside the edge. These are called zeros.",
    "At every one of them, the formula gives exactly zero. And zero is safe. It stays trapped forever.",
    "So the inside of your letters will turn dark."]},
  {"id": "poles", "t": "Add {n} poles just outside", "say": [
    "Now each zero gets a partner on the other side of the edge. These are called poles.",
    "At a pole, the formula divides by zero, and shoots off to infinity.",
    "So everything outside your letters escapes."]},
  {"id": "field", "t": "Together they make a landscape", "say": [
    "Together, they shape a landscape.",
    "There’s a deep valley inside your word, a high plain all around it, and a cliff that runs exactly along your outline.",
    "It works like electric charge: plus on one side, minus on the other, and a sudden jump in between."]},
  {"id": "formula", "t": "One formula, one word", "say": [
    "And this is it. One formula that spells your word.",
    "Every fraction has one zero on the top, and one pole on the bottom. Multiply them all together, and you get f.|Every fraction has one zero on the top, and one pole on the bottom. Multiply them all together, and you get eff.",
    "Change the word, and only the dots change. The formula stays the same."]},
  {"id": "ask", "t": "Ask the Mandelbrot question", "say": [
    "Now we ask every point the old question. Square, add, repeat. Do you escape?",
    "One round. Two rounds. Three. With each round, more points get away, and the edge gets sharper.",
    "And your word freezes out of the numbers."]},
  {"id": "bump", "t": "{n} Mandelbrot sets, holding hands", "say": [
    "Now look closely at the edge. See those bumps?",
    "There’s one for every zero we planted.",
    "On its way across the cliff, the formula passes through every number the Mandelbrot set needs. So it has no choice. It has to draw one."]},
  {"id": "move", "t": "Now it’s yours", "tools": ["zin", "zout", "home"], "say": [
    "Now it’s yours, so here’s what everything does.",
    "Pinch or scroll to zoom, and drag to move. The plus and minus buttons do the same.",
    "If you ever get lost, the little house brings your whole word back."]},
  {"id": "dive", "t": "Dive", "tools": ["dive"], "say": [
    "This is the big one. Dive picks a spot on the edge, and falls in.",
    "It can go so deep that if your word were as wide as the Earth, an atom would look enormous. And it still keeps going.",
    "Press it again to stop."]},
  {"id": "morph", "t": "Morph", "tools": ["morph"], "say": [
    "Morph starts with the classic Mandelbrot set, and bends it into your word.",
    "It’s the same rule the whole way through. Only the k changes.|It’s the same rule the whole way through. Only the kay changes."]},
  {"id": "lens", "t": "Julia lens", "tools": ["julia"], "say": [
    "Remember Gaston Julia? The Julia lens shows you his shapes.",
    "Every point of your word has its own Julia set. Move around, and watch it change.",
    "Inside the letters it’s one solid piece. Outside, it shatters into dust."]},
  {"id": "make", "t": "Make something new", "tools": ["surprise", "draw", "heart", "cat", "star"], "say": [
    "Want something new? The Surprise me button picks a word and new colours for you.",
    "You can also try a heart, a cat or a star.",
    "Or press Draw, scribble anything you like, and turn that into a fractal."]},
  {"id": "look", "t": "Formula, Tune and sound", "tools": ["formula", "tuneb", "snd"], "say": [
    "Formula shows the real formula for your word, with every number in it, ready to copy.",
    "Tune changes the colours, the stars, the speed and the music.",
    "And the speaker at the top turns all the sound on or off."]},
  {"id": "bye", "t": "Go and explore", "tools": ["how", "word"], "say": [
    "That’s everything. Press Story whenever you want to hear this again, or type a new word.",
    "A hundred years ago, people could only imagine this. You get to fly through it.",
    "Ready?",
    "Let’s go!"]}
];
