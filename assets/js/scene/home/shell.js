// ABOUTME: What the old PC in the bedroom answers when a visitor types on it. A handful of words, nothing is run: the real machine is the Kali Box.
const NOTES = ["1. take it apart", "2. see how it works", "3. put it back (optional)"];
const ANSWERS = {
  whoami: () => ["guest"], id: () => ["uid=1001(guest) gid=1001(guest)"], pwd: () => ["/home/guest"], ls: () => ["games  mods  notes.txt"], date: () => [new Date().toDateString()],
  cat: (what) => (!what ? ["meow"] : what === "notes.txt" ? NOTES : [`cat: ${what}: No such file`]), cd: (where) => (!where || where === "~" ? [] : ["games", "mods"].includes(where) ? ["cd: permission denied"] : [`cd: no such directory: ${where}`]),
  sudo: () => ["guest is not in the sudoers file."], help: () => ["whoami  ls  cat  pwd  date  clear"], nmap: () => ["That one runs in the Kali Box."], exit: () => ["The way out is further down."]
};
// Returns the lines it says, or null when the screen is to be wiped.
export function answer(line) {
  const [word = "", ...rest] = line.trim().split(/\s+/); if (!word) return []; if (word === "clear") return null;
  const say = Object.hasOwn(ANSWERS, word.toLowerCase()) ? ANSWERS[word.toLowerCase()] : null; return say ? say(rest.join(" ")) : [`zsh: command not found: ${word}`];
}
