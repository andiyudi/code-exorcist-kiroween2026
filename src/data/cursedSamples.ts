import type { DetectedLanguage } from '../types/exorcist';

export interface CursedSample {
  id: string;
  label: string;
  description: string;
  language: DetectedLanguage;
  code: string;
}

export const cursedSamples: readonly CursedSample[] = [
  {
    id: 'js-async-bug',
    label: 'The Forgotten Promise',
    description: 'JavaScript: an async call that is never awaited.',
    language: 'javascript',
    code: `async function getUserName(id) {
  const response = fetch('/api/users/' + id);
  const user = response.json();
  return user.name;
}

async function showGreeting() {
  const name = getUserName(42);
  console.log('Hello, ' + name);
}

showGreeting();
`,
  },
  {
    id: 'py-off-by-one',
    label: 'The Missing Last Item',
    description: 'Python: a loop that stops one step too early.',
    language: 'python',
    code: `def sum_scores(scores):
    total = 0
    for i in range(len(scores) - 1):
        total += scores[i]
    return total

scores = [10, 20, 30, 40]
print("Total:", sum_scores(scores))
`,
  },
  {
    id: 'sql-injection',
    label: 'The Trusting Query',
    description: 'JavaScript: user input pasted straight into a SQL query.',
    language: 'javascript',
    code: `const express = require('express');
const db = require('./db');
const app = express();

app.get('/user', (req, res) => {
  const name = req.query.name;
  const query = "SELECT * FROM users WHERE name = '" + name + "'";
  db.query(query, (err, rows) => {
    if (err) {
      res.status(500).send('Something went wrong');
      return;
    }
    res.json(rows);
  });
});
`,
  },
  {
    id: 'react-stale-state',
    label: 'The Stale Counter',
    description: 'React: state updates that use an old value.',
    language: 'javascript',
    code: `import { useState } from 'react';

function Counter() {
  const [count, setCount] = useState(0);

  function addThree() {
    setCount(count + 1);
    setCount(count + 1);
    setCount(count + 1);
  }

  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={addThree}>Add 3</button>
    </div>
  );
}

export default Counter;
`,
  },
];
