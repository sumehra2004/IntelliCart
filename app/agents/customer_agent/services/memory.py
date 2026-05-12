from collections import defaultdict, deque


class ConversationMemory:
  def __init__(self, max_turns: int = 8):
    self.max_turns = max_turns
    self._store: dict[str, deque[tuple[str, str]]] = defaultdict(lambda: deque(maxlen=max_turns * 2))

  def add_user_message(self, session_id: str, message: str) -> None:
    self._store[session_id].append(("Customer", message))

  def add_assistant_message(self, session_id: str, message: str) -> None:
    self._store[session_id].append(("Assistant", message))

  def render(self, session_id: str) -> str:
    turns = self._store.get(session_id)
    if not turns:
      return "No prior conversation."
    return "\n".join(f"{role}: {message}" for role, message in turns)


memory = ConversationMemory()
