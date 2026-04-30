import { MayaItem } from '../types';
import { executeAction } from './actionEngine';
import { useMayaStore } from '../store/useMayaStore';
import { MayaLog } from './analytics';

// ============================================================
// Maya Auto-Action Service
// ============================================================
// After categorization, this service immediately executes
// actions for actionable categories. No user intervention.
//
// Actionable: calendar, email, research, shopping
// Non-actionable: reminder, personal (just held)
// ============================================================

const ACTIONABLE_CATEGORIES = ['calendar', 'email', 'research', 'shopping', 'reminder'];

const STATUS_MESSAGES: Record<string, { working: string; done: string }> = {
  calendar: {
    working: 'Maya is adding to your calendar...',
    done: '✓ Added to your calendar',
  },
  email: {
    working: 'Maya is drafting your email...',
    done: 'Email drafted — tap to review and send',
  },
  research: {
    working: 'Maya is researching this for you...',
    done: 'Research brief ready — tap to read',
  },
  shopping: {
    working: 'Maya is finding options for you...',
    done: 'Options found — tap to browse',
  },
  reminder: {
    working: 'Maya is setting your reminder...',
    done: '✓ Reminder added to your calendar',
  },
};

/**
 * Processes a single item — executes the action and updates the store.
 * Runs in the background, doesn't block the UI.
 */
async function processItem(item: MayaItem): Promise<void> {
  const store = useMayaStore.getState();
  const messages = STATUS_MESSAGES[item.category];

  if (!messages) return;

  // Mark as working
  MayaLog.actionStarted(item.category);
  store.updateItem(item.id, {
    status: 'acting' as any,
    statusDetail: messages.working,
  });

  try {
    const actionData = await executeAction(item);

    if (actionData) {
      MayaLog.actionCompleted(item.category, messages.done);
      store.updateItem(item.id, {
        status: 'ready',
        statusDetail: messages.done,
        actionData,
      });
    } else {
      store.updateItem(item.id, {
        status: 'ready',
        statusDetail: 'Categorized and held by Maya',
      });
    }
  } catch (error) {
    console.error(`Auto-action failed for ${item.category}:`, error);
    MayaLog.actionFailed(item.category, String(error));
    store.updateItem(item.id, {
      status: 'ready',
      statusDetail: 'Maya couldn\'t complete this — tap to retry',
    });
  }
}

/**
 * Takes an array of newly categorized items and executes
 * actions sequentially with delays to avoid API rate limits.
 * Non-actionable items (personal) are left as-is.
 */
export function autoExecuteActions(items: MayaItem[]): void {
  const actionableItems = items.filter((item) =>
    ACTIONABLE_CATEGORIES.includes(item.category)
  );

  if (actionableItems.length === 0) return;

  // Execute sequentially with 1s delay between each
  const executeSequentially = async () => {
    for (let i = 0; i < actionableItems.length; i++) {
      try {
        await processItem(actionableItems[i]);
      } catch (err) {
        console.error('Auto-action error:', err);
      }
      // Wait 1 second between actions to avoid rate limits
      if (i < actionableItems.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
  };

  executeSequentially();
}
