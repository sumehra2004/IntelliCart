from collections import defaultdict, deque


class AnalystMemory:
  def __init__(self, max_messages: int = 10):
    self._messages = defaultdict(lambda: deque(maxlen=max_messages))

  def add_user_message(self, session_id: str, content: str) -> None:
    self._messages[session_id].append(("Admin", content))

  def add_assistant_message(self, session_id: str, content: str) -> None:
    self._messages[session_id].append(("Analyst", content))

  def render(self, session_id: str) -> str:
    messages = self._messages.get(session_id)
    if not messages:
      return "No previous analytics conversation."
    return "\n".join(f"{role}: {content}" for role, content in messages)


memory = AnalystMemory()

