import { MessageCirclePlus, Trash2 } from 'lucide-react'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { formatDate } from '../../../lib/format'
import type { Conversation } from '../api/tutorApi'

/** What ChatList needs. */
type ChatListProps = {
  chats: Conversation[]
  openId: number | null
  onOpen: (id: number | null) => void
  onDelete: (id: number) => void
}

/** My chats, newest first. "New" only opens an empty chat. It is saved with the first question. */
export function ChatList({ chats, openId, onOpen, onDelete }: ChatListProps) {
  return (
    <Card
      className="chat-side"
      title="My chats"
      actions={
        <Button variant="ai" className="btn-sm" onClick={() => onOpen(null)}>
          <MessageCirclePlus size={14} /> New
        </Button>
      }
    >
      {chats.length === 0 ? <p className="muted small">Your questions are saved here.</p> : null}
      <div className="chat-list">
        {chats.map((chat) => (
          <div key={chat.id} className={`chat-row ${chat.id === openId ? 'active' : ''}`}>
            <button className="chat-row-open" onClick={() => onOpen(chat.id)}>
              <strong>{chat.title}</strong>
              <small>
                {chat.courseTitle ?? 'Any subject'} · {formatDate(chat.updatedAt)}
              </small>
            </button>
            <button className="icon-btn" aria-label="Delete chat" onClick={() => onDelete(chat.id)}>
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>
    </Card>
  )
}
