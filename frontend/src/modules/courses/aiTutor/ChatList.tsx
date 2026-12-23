import { MessageCirclePlus, Trash2 } from 'lucide-react'
import type { Dispatch, SetStateAction } from 'react'
import { Button } from '../../../components/Button'
import { Card } from '../../../components/Card'
import { Loader } from '../../../components/Loader'
import type { ApiState } from '../../../lib/useApi'
import type { Conversation } from '../api/tutorApi'

/** What ChatList needs. */
type ChatListProps = {
  newChat: () => Promise<number | null>
  allChats: ApiState<Conversation[]>
  chats: Conversation[]
  active: number | null
  setActive: Dispatch<SetStateAction<number | null>>
  remove: (id: number) => Promise<void>
}

/** My chats, newest first. */
export function ChatList({ newChat, allChats, chats, active, setActive, remove }: ChatListProps) {
  return (
    <Card
      ai
      title="Chats"
      actions={
        <Button variant="ai" className="btn-sm" onClick={newChat}>
          <MessageCirclePlus size={14} /> New
        </Button>
      }
    >
      <Loader state={allChats}>
        {() =>
          chats.length === 0 ? (
            <p className="muted small">No chats yet. Ask your first question.</p>
          ) : (
            <div className="chat-list">
              {chats.map((c) => (
                <ChatRow key={c.id} chat={c} active={active} setActive={setActive} remove={remove} />
              ))}
            </div>
          )
        }
      </Loader>
    </Card>
  )
}

/** What ChatRow needs. */
type ChatRowProps = {
  chat: Conversation
  active: number | null
  setActive: Dispatch<SetStateAction<number | null>>
  remove: (id: number) => Promise<void>
}

/** One chat in the list, with a delete button. */
function ChatRow({ chat, active, setActive, remove }: ChatRowProps) {
  return (
    <div className="row" style={{ flexWrap: 'nowrap', gap: '0.25rem' }}>
      <button
        className={active === chat.id ? 'active' : ''}
        style={{ flex: 1, minWidth: 0 }}
        onClick={() => setActive(chat.id)}
      >
        <strong
          className="small"
          style={{
            display: 'block',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {chat.title}
        </strong>
        <span className="muted small">{chat.courseTitle ?? 'General'}</span>
      </button>
      <button className="icon-btn" aria-label="Delete chat" onClick={() => remove(chat.id)}>
        <Trash2 size={14} />
      </button>
    </div>
  )
}
