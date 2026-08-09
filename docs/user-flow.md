# User flow

```mermaid
flowchart TD
    A[Open Threadlight] --> B[Read visible target sequence]
    B --> C[Select a matching first star]
    C --> D{Adjacent and correct?}
    D -- Yes --> E[Extend luminous thread and increase score]
    E --> F{Sequence complete?}
    F -- No --> D
    F -- Yes --> G[Add spark and round bonus]
    G --> H[Advance to a longer generated weave]
    D -- No --> I[Lose one spark]
    I --> J{Sparks remaining?}
    J -- Yes --> D
    J -- No --> K[Reveal one valid route]
    K --> L[Retry the same round with a new grid]
```

## Keyboard path

Tab reaches the board and controls. Arrow keys move focus between grid neighbours; Enter or Space activates a star. Native dialogs preserve Escape-to-close behavior and return the player to the game flow.
