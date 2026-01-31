// Simple event emitter for cart updates
type CartEventListener = () => void;

class CartEventEmitter {
  private listeners: CartEventListener[] = [];

  subscribe(listener: CartEventListener): () => void {
    this.listeners.push(listener);
    
    // Return unsubscribe function
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  emit(): void {
    this.listeners.forEach(listener => {
      try {
        listener();
      } catch (error) {
        console.error('[CartEvents] Error in listener:', error);
      }
    });
  }
}

export const cartEvents = new CartEventEmitter();
