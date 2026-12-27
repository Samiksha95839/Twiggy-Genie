import { useEffect, useMemo, useState } from 'react'
import './App.css'
import Auth from './Auth'
import { apiRequest } from './api'

function App() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('twiggy_user') || 'null')
    } catch {
      return null
    }
  })
  const [token, setToken] = useState(() => localStorage.getItem('twiggy_token'))

  const [message, setMessage] = useState('')
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: "Hey! 👋 I'm Twiggy, your food ordering assistant. What are you craving today?"
    }
  ])

  const [cart, setCart] = useState([])
  const [activeTab, setActiveTab] = useState('Chat')
  const [restaurants, setRestaurants] = useState([])
  const [selectedRestaurant, setSelectedRestaurant] = useState(null)
  const [menu, setMenu] = useState([])

  // Keep each loading state independent so loading a menu does not
  // accidentally hide or block the restaurant list.
  const [restaurantsLoading, setRestaurantsLoading] = useState(false)
  const [menuLoading, setMenuLoading] = useState(false)
  const [cartLoading, setCartLoading] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)
  const [chatLoading, setChatLoading] = useState(false)

  const [error, setError] = useState('')
  const [orderPreview, setOrderPreview] = useState(null)
  const [confirmationId, setConfirmationId] = useState(null)
  const [orderMessage, setOrderMessage] = useState('')
  const [lastOrderId, setLastOrderId] = useState(
    () => localStorage.getItem('twiggy_last_order') || ''
  )
  const [orderDetails, setOrderDetails] = useState(null)

  const normalizeCart = (data) => {
    const rawItems = Array.isArray(data)
      ? data
      : Array.isArray(data?.cart?.items)
        ? data.cart.items
        : Array.isArray(data?.items)
          ? data.items
          : Array.isArray(data?.cart)
            ? data.cart
            : []

    return rawItems.map((item) => {
      const dish =
        item.dish_id && typeof item.dish_id === 'object'
          ? item.dish_id
          : item.dish && typeof item.dish === 'object'
            ? item.dish
            : item

      const logicalDishId =
        dish.id ||
        (typeof item.dish_id === 'string' ? item.dish_id : '') ||
        item.dishId ||
        ''

      return {
        ...dish,
        id: logicalDishId,
        _id: dish._id || item._id || logicalDishId,
        name: dish.name || item.name || 'Food item',
        price: Number(dish.price ?? item.price ?? 0),
        quantity: Number(item.quantity || 1)
      }
    })
  }

  const handleAuth = (userData, authToken) => {
    setUser(userData)
    setToken(authToken)
    localStorage.setItem('twiggy_user', JSON.stringify(userData))
    localStorage.setItem('twiggy_token', authToken)
  }

  const logout = () => {
    localStorage.removeItem('twiggy_token')
    localStorage.removeItem('twiggy_user')
    setUser(null)
    setToken(null)
    setCart([])
    setRestaurants([])
    setMenu([])
    setSelectedRestaurant(null)
    setOrderPreview(null)
    setConfirmationId(null)
    setOrderDetails(null)
    setError('')
    setOrderMessage('')
  }

  const loadCart = async () => {
    if (!token) return

    setCartLoading(true)
    try {
      const data = await apiRequest('/cart', {}, token)
      setCart(normalizeCart(data))
    } catch (err) {
      setError(err.message || 'Unable to load cart.')
    } finally {
      setCartLoading(false)
    }
  }

  const loadRestaurants = async () => {
    if (!user?.city || !token) {
      setError('Your city is missing from your profile. Please update your profile.')
      return
    }

    setRestaurantsLoading(true)
    setError('')

    try {
      const data = await apiRequest(
        `/restaurants/search?city=${encodeURIComponent(user.city)}`,
        {},
        token
      )
      setRestaurants(Array.isArray(data.restaurants) ? data.restaurants : [])
    } catch (err) {
      setError(err.message || 'Unable to search restaurants.')
      setRestaurants([])
    } finally {
      setRestaurantsLoading(false)
    }
  }

  const loadMenu = async (restaurant) => {
    // The API route searches by the restaurant's public id (for example R001),
    // not MongoDB's _id.
    const restaurantId = restaurant?.id || restaurant?.restaurant_id

    if (!restaurantId) {
      setError('Restaurant ID is missing. Please refresh the restaurant list.')
      return
    }

    setSelectedRestaurant(restaurant)
    setMenu([])
    setMenuLoading(true)
    setError('')
    setOrderPreview(null)
    setConfirmationId(null)

    try {
      const data = await apiRequest(
        `/restaurants/${encodeURIComponent(restaurantId)}/menu`,
        {},
        token
      )

      if (!data.success) {
        throw new Error(data.message || 'Unable to load this menu.')
      }

      setMenu(Array.isArray(data.dishes) ? data.dishes : [])
      if (!Array.isArray(data.dishes) || data.dishes.length === 0) {
        setError('This restaurant currently has no dishes listed.')
      }
    } catch (err) {
      setMenu([])
      setError(err.message || 'Unable to load restaurant menu.')
    } finally {
      setMenuLoading(false)
    }
  }

  
const addToCart = async (item) => {
  const dishId =
    item?.id ||
    (typeof item?.dish_id === 'string' ? item.dish_id : '') ||
    item?.dishId ||
    ''

  if (!dishId || dishId.length === 24) {
    setError('Invalid dish ID. Please refresh the menu and try again.')
    return
  }

  try {
    setError('')

    await apiRequest(
      '/cart/add',
      {
        method: 'POST',
        body: JSON.stringify({
          dish_id: dishId,
          quantity: 1
        })
      },
      token
    )

    await loadCart()

    setMessages((prev) => [
      ...prev,
      {
        role: 'assistant',
        text: `${item.name} added to your cart!`
      }
    ])
  } catch (err) {
    setError(err.message)
  }
}


  // This is a basic restaurant-search helper, not an LLM-powered AI agent.
  // Real AI/MCP orchestration requires a backend agent endpoint.
  const sendMessage = async () => {
    const userMessage = message.trim()
    if (!userMessage || chatLoading) return

    setMessage('')
    setError('')
    setChatLoading(true)
    setMessages((prev) => [
      ...prev,
      { role: 'user', text: userMessage },
      { role: 'assistant', text: 'I am checking restaurants and menu options for you...' }
    ])

    try {
      const lower = userMessage.toLowerCase()
      const params = new URLSearchParams({ city: user.city || '' })

      if (/\b(veg|vegetarian)\b/.test(lower)) params.set('veg', 'true')

      const priceMatch = lower.match(/(?:under|below|less than|within)\s*₹?\s*(\d+)/i)
      if (priceMatch) params.set('maxPrice', priceMatch[1])

      const ratingMatch = lower.match(/(?:rating|rated)\s*(?:above|over|at least)?\s*(\d(?:\.\d)?)/i)
      if (ratingMatch) params.set('minRating', ratingMatch[1])

      const data = await apiRequest(
        `/restaurants/search?${params.toString()}`,
        {},
        token
      )

      const found = Array.isArray(data.restaurants) ? data.restaurants : []
      setRestaurants(found)

      const reply = found.length
        ? `I found ${found.length} restaurants in ${user.city}. Open the Restaurants tab to explore them and choose a menu. 🍽️`
        : `I couldn't find matching restaurants in ${user.city}. Try a different food preference or open Restaurants to see all available options.`

      setMessages((prev) => [
        ...prev.slice(0, -1),
        { role: 'assistant', text: reply }
      ])
    } catch (err) {
      setMessages((prev) => [
        ...prev.slice(0, -1),
        { role: 'assistant', text: `Sorry, I couldn't complete that search: ${err.message}` }
      ])
    } finally {
      setChatLoading(false)
    }
  }

  const previewOrder = async () => {
    if (cart.length === 0) {
      setError('Your cart is empty. Add a dish before reviewing your order.')
      return
    }

    setActionLoading(true)
    setError('')
    setOrderMessage('')
    setConfirmationId(null)

    try {
      const data = await apiRequest(
        '/orders/preview',
        {
          method: 'POST',
          body: JSON.stringify({})
        },
        token
      )

      setOrderPreview(data)

      const id =
        data.confirmation_id ||
        data.confirmationId ||
        data.preview?.confirmation_id ||
        data.preview?.confirmationId

      setConfirmationId(id || null)

      if (!id) {
        setError(
          'The preview was returned, but no confirmation ID was found. The backend preview response needs to be checked.'
        )
      }
    } catch (err) {
      setOrderPreview(null)
      setError(err.message || 'Unable to create order preview.')
    } finally {
      setActionLoading(false)
    }
  }

  const getPreviewTotal = () => {
    const candidates = [
      orderPreview?.total,
      orderPreview?.total_amount,
      orderPreview?.totalAmount,
      orderPreview?.preview?.total,
      orderPreview?.preview?.total_amount,
      orderPreview?.order?.total
    ]

    const found = candidates.find((value) => value !== undefined && value !== null)
    return Number(found || 0)
  }

  const placeOrder = async () => {
    if (!confirmationId) {
      setError('Please generate an order preview first.')
      return
    }

    const amount = getPreviewTotal()
    const isHighValue = amount > 2000

    if (!window.confirm('Have you reviewed the order and do you want to place it?')) {
      return
    }

    if (
      isHighValue &&
      !window.confirm('This order is above ₹2,000. Do you explicitly confirm this high-value order?')
    ) {
      return
    }

    setActionLoading(true)
    setError('')
    setOrderMessage('Placing your order...')

    try {
      const data = await apiRequest(
        '/orders/place',
        {
          method: 'POST',
          body: JSON.stringify({
            confirm: true,
            confirmation_id: confirmationId,
            additional_confirmation: isHighValue
          })
        },
        token
      )

      const order = data.order || data
      const orderId =
        order._id ||
        order.order_id ||
        order.orderId ||
        data.order_id ||
        data.orderId

      if (orderId) {
        const savedId = String(orderId)
        setLastOrderId(savedId)
        localStorage.setItem('twiggy_last_order', savedId)
      }

      setOrderMessage(data.message || 'Order placed successfully!')
      setOrderDetails(data)
      setOrderPreview(null)
      setConfirmationId(null)
      await loadCart()
    } catch (err) {
      setOrderMessage('')
      setError(err.message || 'Unable to place order.')
    } finally {
      setActionLoading(false)
    }
  }

  const trackLastOrder = async () => {
    if (!lastOrderId) {
      setError('You have not placed an order from this session yet.')
      return
    }

    setActionLoading(true)
    setError('')

    try {
      const data = await apiRequest(
        `/orders/track/${encodeURIComponent(lastOrderId)}`,
        {},
        token
      )
      setOrderDetails(data)
    } catch (err) {
      setError(err.message || 'Unable to track this order.')
    } finally {
      setActionLoading(false)
    }
  }

  const total = useMemo(
    () => cart.reduce(
      (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0),
      0
    ),
    [cart]
  )

  useEffect(() => {
    if (user && token) {
      loadCart()
      loadRestaurants()
    }
    // Load data when the authenticated user/token changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, token])

  if (!user || !token) {
    return <Auth onAuth={handleAuth} />
  }

  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-icon">🍃</span>
          <div>
            <h2>Twiggy Genie</h2>
            <small>AI FOOD ASSISTANT</small>
          </div>
        </div>

        <button
          className="new-chat"
          onClick={() => {
            setMessages([
              {
                role: 'assistant',
                text: `Hey ${user.name}! 👋 What would you like to eat today?`
              }
            ])
            setActiveTab('Chat')
            setError('')
          }}
        >
          + New Chat
        </button>

        <p className="nav-heading">WORKSPACE</p>

        {['Chat', 'Restaurants', 'My Orders', 'Profile'].map((tab) => (
          <button
            key={tab}
            className={`nav-item ${activeTab === tab ? 'active' : ''}`}
            onClick={() => {
              setActiveTab(tab)
              setError('')

              if (tab === 'Restaurants') loadRestaurants()
              if (tab === 'My Orders' && lastOrderId) trackLastOrder()
            }}
          >
            {tab === 'Chat'
              ? '💬'
              : tab === 'Restaurants'
                ? '🍽️'
                : tab === 'My Orders'
                  ? '📦'
                  : '👤'}
            <span>{tab}</span>
          </button>
        ))}

        <div className="sidebar-bottom">
          <div className="online-dot"></div>
          <span>Welcome, {user.name}</span>
          <button onClick={logout}>Logout</button>
        </div>
      </aside>

      <main className="chat-section">
        <header className="topbar">
          <div>
            <h3>{activeTab === 'Chat' ? 'Food Assistant' : activeTab}</h3>
            <p>Discover food you'll love</p>
          </div>

          <div className="user-avatar">
            {user.name?.charAt(0).toUpperCase()}
          </div>
        </header>

        <div className="chat-content">
          {error && (
            <p role="alert" style={{ color: 'red', margin: '10px 0' }}>
              {error}
            </p>
          )}

          {activeTab === 'Chat' && (
            <>
              <div className="welcome-section">
                <span className="welcome-icon">🥗</span>
                <h1>Your cravings,<br /><span>our command.</span></h1>
                <p>
                  Tell Twiggy what you're craving. We'll help you explore
                  available restaurants and meals.
                </p>
              </div>

              <div className="messages">
                {messages.map((msg, index) => (
                  <div key={index} className={`message ${msg.role}`}>
                    {msg.role === 'assistant' && (
                      <span className="bot-icon">🍃</span>
                    )}
                    <div className="message-bubble">{msg.text}</div>
                  </div>
                ))}
              </div>

              <div className="suggestions">
                <button onClick={() => setMessage('Find vegetarian food')}>
                  🥦 Vegetarian food
                </button>
                <button onClick={() => setMessage('I want something spicy')}>
                  🌶️ Something spicy
                </button>
                <button onClick={() => setMessage('Suggest food under ₹300')}>
                  💰 Under ₹300
                </button>
              </div>

              <div className="chat-input">
                <input
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                  placeholder="Tell me what you want to eat..."
                  disabled={chatLoading}
                />
                <button onClick={sendMessage} disabled={chatLoading || !message.trim()}>
                  {chatLoading ? '...' : '➤'}
                </button>
              </div>

              <p className="disclaimer">
                Review your order before confirming.
              </p>
            </>
          )}

          
{activeTab === 'Restaurants' && (
  <div style={{ padding: '10px 4px' }}>

    {/* Restaurant Heading */}
    <div style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: '12px',
      marginBottom: '22px'
    }}>
      <div>
        <h2 style={{ color: '#3478b8', margin: '0 0 5px' }}>
          Discover Restaurants 🍽️
        </h2>
        <p style={{ margin: 0, color: '#7890a5' }}>
          Explore delicious food in {user.city}
        </p>
      </div>

      <button
        onClick={loadRestaurants}
        disabled={restaurantsLoading}
        style={{
          background: '#e2f1ff',
          color: '#3478b8',
          border: '1px solid #c8e2f8',
          borderRadius: '12px',
          padding: '11px 16px',
          fontWeight: '600'
        }}
      >
        {restaurantsLoading ? 'Refreshing...' : '↻ Refresh'}
      </button>
    </div>

    {/* Restaurant List */}
    <h3 style={{ color: '#385d7c', marginBottom: '14px' }}>
      Restaurants for you
    </h3>

    {restaurantsLoading && <p>Loading restaurants...</p>}

    {!restaurantsLoading && restaurants.length === 0 && (
      <p>No restaurants found in {user.city}.</p>
    )}

    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))',
      gap: '16px',
      marginBottom: '30px'
    }}>
      {!restaurantsLoading && restaurants.map((restaurant) => {
        const isSelected =
          selectedRestaurant?.id === restaurant.id ||
          selectedRestaurant?._id === restaurant._id;

        return (
          <div
            key={restaurant.id || restaurant._id}
            style={{
              background: '#ffffff',
              border: isSelected
                ? '2px solid #5b9bd5'
                : '1px solid #dcecf9',
              borderRadius: '18px',
              padding: '17px',
              boxShadow: '0 6px 18px rgba(72,130,180,0.09)',
              transition: '0.2s'
            }}
          >
            <div style={{
              height: '90px',
              background: 'linear-gradient(135deg, #dcefff, #eff8ff)',
              borderRadius: '13px',
              display: 'grid',
              placeItems: 'center',
              fontSize: '43px',
              marginBottom: '13px'
            }}>
              🍽️
            </div>

            <h3 style={{
              color: '#315f86',
              margin: '0 0 7px',
              fontSize: '17px'
            }}>
              {restaurant.name}
            </h3>

            <p style={{
              color: '#71869a',
              fontSize: '13px',
              margin: '5px 0'
            }}>
              {restaurant.cuisine || 'Restaurant'}
            </p>

            <p style={{
              color: '#71869a',
              fontSize: '13px',
              margin: '5px 0 12px'
            }}>
              ⭐ {restaurant.rating || 'New'}
            </p>

            <span style={{
              display: 'inline-block',
              background: restaurant.is_open === false ? '#fff0f0' : '#e8f8ef',
              color: restaurant.is_open === false ? '#c0394b' : '#278653',
              borderRadius: '20px',
              padding: '5px 10px',
              fontSize: '11px',
              fontWeight: '600',
              marginBottom: '13px'
            }}>
              {restaurant.is_open === false ? '● Closed' : '● Open'}
            </span>

            <button
              onClick={() => loadMenu(restaurant)}
              disabled={menuLoading || restaurant.is_open === false}
              style={{
                width: '100%',
                padding: '11px',
                background: isSelected
                  ? '#3478b8'
                  : '#e5f2ff',
                color: isSelected ? '#ffffff' : '#3478b8',
                border: 'none',
                borderRadius: '11px',
                fontWeight: '700',
                cursor: 'pointer'
              }}
            >
              {isSelected && menuLoading ? 'Loading...' : 'Explore Menu →'}
            </button>
          </div>
        );
      })}
    </div>

    {/* Selected Restaurant Menu */}
    {selectedRestaurant && (
      <div style={{
        background: '#edf7ff',
        borderRadius: '20px',
        padding: '20px',
        border: '1px solid #d7eafb'
      }}>
        <h2 style={{ color: '#3478b8', marginTop: 0 }}>
          🍴 {selectedRestaurant.name}
        </h2>

        <p style={{ color: '#71869a', marginTop: '-8px' }}>
          Explore our delicious menu
        </p>

        {menuLoading && <p>Loading menu...</p>}

        {!menuLoading && menu.length === 0 && (
          <p>No dishes found for this restaurant.</p>
        )}

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
          gap: '15px'
        }}>
          {!menuLoading && menu.map((dish) => (
            <div
              key={dish.id || dish._id}
              style={{
                background: '#ffffff',
                padding: '16px',
                borderRadius: '17px',
                border: '1px solid #dcecf9',
                boxShadow: '0 5px 15px rgba(72,130,180,0.08)'
              }}
            >
              <div style={{
                height: '75px',
                background: '#eaf5ff',
                borderRadius: '12px',
                display: 'grid',
                placeItems: 'center',
                fontSize: '38px',
                marginBottom: '12px'
              }}>
                🍲
              </div>

              <h3 style={{
                color: '#315f86',
                fontSize: '16px',
                margin: '0 0 8px'
              }}>
                {dish.name}
              </h3>

              <p style={{
                color: '#71869a',
                fontSize: '12px',
                margin: '5px 0'
              }}>
                {dish.veg_type || 'Food'}
                {dish.jain_friendly ? ' · Jain-friendly' : ''}
              </p>

              <p style={{
                color: '#3478b8',
                fontWeight: '800',
                fontSize: '19px',
                margin: '10px 0'
              }}>
                ₹{dish.price}
              </p>

              <p style={{
                color: '#71869a',
                fontSize: '12px',
                margin: '5px 0 13px'
              }}>
                ⭐ {dish.rating ?? 'New'}
              </p>

              <button
                onClick={() => addToCart(dish)}
                disabled={
                  actionLoading ||
                  restaurantIsClosed(selectedRestaurant)
                }
                style={{
                  width: '100%',
                  padding: '11px',
                  background: '#5b9bd5',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '11px',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
              >
                {actionLoading ? 'Please wait...' : '+ Add to Cart'}
              </button>
            </div>
          ))}
        </div>
      </div>
    )}
  </div>
)}


          
{activeTab === 'My Orders' && (
  <div>
    <h2>My Orders</h2>

    {lastOrderId ? (
      <>
        <p>Latest order ID: {lastOrderId}</p>

        <button
          onClick={trackLastOrder}
          disabled={actionLoading}
        >
          {actionLoading ? 'Checking...' : 'Refresh Order Status'}
        </button>

        <button
          style={{
            marginLeft: '10px',
            background: '#dc3545',
            color: 'white',
            padding: '10px 16px',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer'
          }}
          disabled={actionLoading}
          onClick={async () => {
            if (!window.confirm('Are you sure you want to cancel this order?')) {
              return
            }

            try {
              setActionLoading(true)
              setError('')

              const result = await apiRequest(
                `/orders/cancel/${lastOrderId}`,
                {
                  method: 'POST',
                  body: JSON.stringify({})
                },
                token
              )

              setOrderDetails(result.order || result)
              setOrderMessage(
                result.message || 'Order cancelled successfully!'
              )
            } catch (err) {
              setError(err.message)
            } finally {
              setActionLoading(false)
            }
          }}
        >
          Cancel Order
        </button>
      </>
    ) : (
      <p>No recent order found. Place an order to see its status here.</p>
    )}

    {orderDetails && (
      <pre style={{
        whiteSpace: 'pre-wrap',
        overflowWrap: 'anywhere',
        background: '#f5f5f5',
        padding: '12px',
        borderRadius: '8px'
      }}>
        {JSON.stringify(orderDetails, null, 2)}
      </pre>
    )}
  </div>
)}


          {activeTab === 'Profile' && (
            <div>
              <h2>My Profile</h2>
              <p>Name: {user.name}</p>
              <p>Email: {user.email}</p>
              <p>City: {user.city}</p>
              <p>Diet: {user.diet || 'No preference'}</p>
              <p>Budget: ₹{user.budget || 500}</p>
            </div>
          )}
        </div>
      </main>

      <aside className="cart-section">
        <div className="cart-header">
          <div>
            <h3>🛒 Your Cart</h3>
            <p>{cart.length} different items</p>
          </div>

          <span className="cart-count">
            {cart.reduce((sum, item) => sum + item.quantity, 0)}
          </span>
        </div>

        {cartLoading && <p>Refreshing cart...</p>}

        {cart.length === 0 ? (
          <div className="empty-cart">
            <span>🛍️</span>
            <h3>Your cart is empty</h3>
            <p>Your delicious journey starts with a great meal.</p>
          </div>
        ) : (
          <div className="cart-items">
            {cart.map((item, index) => (
              <div className="cart-item" key={item.id || item._id || index}>
                <div>
                  <strong>{item.name}</strong>
                  <p>₹{item.price} × {item.quantity}</p>
                </div>
                <b>₹{(item.price * item.quantity).toFixed(2)}</b>
              </div>
            ))}
          </div>
        )}

        <div className="cart-footer">
          <div className="total-row">
            <span>Subtotal</span>
            <strong>₹{total.toFixed(2)}</strong>
          </div>

          <button
            className="checkout-button"
            disabled={cart.length === 0 || actionLoading}
            onClick={previewOrder}
          >
            {actionLoading ? 'Please wait...' : 'Review Order →'}
          </button>

          {orderPreview && (
            <div style={{ marginTop: '15px' }}>
              <h4>Order Preview</h4>
              <pre style={{
                whiteSpace: 'pre-wrap',
                overflowWrap: 'anywhere',
                fontSize: '12px'
              }}>
                {JSON.stringify(orderPreview, null, 2)}
              </pre>

              <button
                className="checkout-button"
                disabled={!confirmationId || actionLoading}
                onClick={placeOrder}
              >
                Confirm & Place Order
              </button>
            </div>
          )}

          {orderMessage && (
            <p style={{ color: 'green' }}>{orderMessage}</p>
          )}

          <p>🔒 Secure checkout</p>
        </div>
      </aside>
    </div>
  )
}

function restaurantIsClosed(restaurant) {
  return restaurant?.is_open === false
}

export default App
