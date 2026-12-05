/* Shapereads catalog data: books, Perch questions, Fledge nudges.
   Pure data, no DOM access. Load before the main script. */
var BOOKS=[
{t:"Treasure Island",a:"Robert Louis Stevenson",v:"Courage",d:1,b:"A boy faces pirates and his own fear, and learns who is worth following."},
{t:"Les Misérables",a:"Victor Hugo",v:"Courage",d:3,b:"One act of mercy sets a hunted man on a long road toward conscience."},
{t:"Adventures of Huckleberry Finn",a:"Mark Twain",v:"Honesty",d:2,b:"A boy on a raft weighs what he was taught against what he sees."},
{t:"Pride and Prejudice",a:"Jane Austen",v:"Honesty",d:2,b:"Two proud people must admit how wrong their first judgments were."},
{t:"A Christmas Carol",a:"Charles Dickens",v:"Compassion",d:1,b:"A miser is shown what his coldness costs the people around him."},
{t:"Little Women",a:"Louisa May Alcott",v:"Compassion",d:2,b:"Four sisters learn generosity in a house that has little to spare."},
{t:"Jane Eyre",a:"Charlotte Brontë",v:"Perseverance",d:3,b:"An orphan keeps her self-respect through loss, cruelty and temptation."},
{t:"Robinson Crusoe",a:"Daniel Defoe",v:"Perseverance",d:2,b:"Alone on an island, a castaway rebuilds a life one task at a time."},
{t:"Aesop’s Fables",a:"Aesop",v:"Wisdom",d:1,b:"Short stories with sharp edges about pride, patience and good sense."},
{t:"Meditations",a:"Marcus Aurelius",v:"Wisdom",d:3,b:"An emperor’s private notes on keeping a steady mind."},
{t:"The Secret Garden",a:"Frances Hodgson Burnett",v:"Honesty",d:1,b:"A lonely girl finds a locked garden and learns that tending living things heals tender hearts."},
{t:"The Fellowship of the Ring",a:"J.R.R. Tolkien",v:"Courage",d:3,ext:1,b:"A small hobbit takes up a great burden and finds that courage grows with every step."},
{t:"Anne of Green Gables",a:"L. M. Montgomery",v:"Wisdom",d:1,b:"An imaginative orphan turns every mistake into a lesson and every neighbor into a friend."}];
var PQ={
Courage:["When was fear the sensible response, and when was it only a habit?","Who in this story acts bravely without an audience?"],
Honesty:["What does the truth cost the character, and who pays?","Where does a kind lie turn into a betrayal?"],
Compassion:["Whose pain does the main character notice last, and why?","What would it take for you to help someone you dislike?"],
Perseverance:["Which setback in this story could have ended it, and what kept things going?","What is the difference between stubbornness and endurance here?"],
Wisdom:["Which belief of the narrator would you test first?","What would change if the character waited a day before deciding?"]};
var FQ=["Read a few pages, then ask what the author wants you to question.","A good book leaves a question behind. Keep it.","Slow reading is still reading. The owl is not in a hurry.","Pick one line today and carry it with you."];
