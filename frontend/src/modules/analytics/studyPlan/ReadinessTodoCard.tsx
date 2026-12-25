import { CalendarCheck, ListTodo, Target } from 'lucide-react'
import { Link } from 'react-router'
import { Card } from '../../../components/Card'
import '../styles/readiness.css'

/** What to do before the exam. */
export function ReadinessTodoCard({ advice }: { advice: string[] }) {
  return (
    <Card title="Do this before the exam" icon={ListTodo}>
      <ul className="todo-list">
        {advice.map((text) => (
          <li key={text}>
            <Target size={17} /> <span>{text}</span>
          </li>
        ))}
      </ul>
      <Link className="btn btn-primary" to="/student/study-plan">
        <CalendarCheck size={16} /> Open my study plan
      </Link>
    </Card>
  )
}
