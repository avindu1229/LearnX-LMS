import { Download } from 'lucide-react'
import { createPortal } from 'react-dom'
import { Button } from '../../../components/Button'
import type { PracticeQuestion } from '../../courses/api/practiceApi'
import '../styles/print-paper.css'

/** What DownloadPaper needs. The title is also the name of the PDF file. */
type DownloadPaperProps = { title: string; course: string; questions: PracticeQuestion[] }

/**
 * Opens the print window of the browser with only the paper in it. There the student saves it as a PDF or prints it.
 * The browser makes the PDF, so Sinhala letters are always right.
 */
export function DownloadPaper({ title, course, questions }: DownloadPaperProps) {
  const download = () => {
    const pageTitle = document.title
    document.title = title
    window.addEventListener('afterprint', () => (document.title = pageTitle), { once: true })
    window.print()
  }
  return (
    <>
      <Button variant="secondary" onClick={download}>
        <Download size={16} /> Download paper (PDF)
      </Button>
      {createPortal(<PrintPaper title={title} course={course} questions={questions} />, document.body)}
    </>
  )
}

/** The paper for the printer. It is hidden on the screen. */
function PrintPaper({ title, course, questions }: DownloadPaperProps) {
  return (
    <div className="print-paper">
      <h1>{title}</h1>
      <p>{course}</p>
      <p className="print-name">Name: ______________________ Date: ______________</p>
      <ol>
        {questions.map((q) => (
          <li key={q.id}>
            <p>{q.text}</p>
            {q.type === 'MCQ' ? (
              q.options?.map((option, i) => (
                <div key={option.id}>
                  ({'ABCDEFGH'[i]}) {option.text}
                </div>
              ))
            ) : (
              <div>{q.type === 'TRUE_FALSE' ? 'True / False' : 'Answer: ______________________'}</div>
            )}
          </li>
        ))}
      </ol>
    </div>
  )
}
