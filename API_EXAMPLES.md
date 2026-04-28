# API Examples

Base URL when running locally: `http://localhost:80` (via Nginx gateway)

---

## Auth Service

### Register
```bash
curl -X POST http://localhost/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","username":"alice","password":"secret123"}'
```

### Login
```bash
curl -X POST http://localhost/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"secret123"}'
# → { "access_token": "<JWT>", "token_type": "bearer", "user": {...} }
```

### Get current user
```bash
curl http://localhost/auth/me \
  -H "Authorization: Bearer <JWT>"
```

---

## Listing Service

### Create listing (status → pending_moderation → approved/rejected via Kafka)
```bash
curl -X POST http://localhost/listings/ \
  -H "Authorization: Bearer <JWT>" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "iPhone 15 Pro",
    "description": "Mint condition, 1 month old",
    "price": 99900,
    "category": "electronics"
  }'
```

### List approved listings
```bash
curl "http://localhost/listings/?status=approved"
```

### Update listing
```bash
curl -X PUT http://localhost/listings/1 \
  -H "Authorization: Bearer <JWT>" \
  -H "Content-Type: application/json" \
  -d '{"price": 89900}'
```

### Delete listing
```bash
curl -X DELETE http://localhost/listings/1 \
  -H "Authorization: Bearer <JWT>"
```

---

## Moderation Service

### View moderation decision for a listing
```bash
curl http://localhost/moderation/logs/1
# → [{"id":1,"listing_id":1,"decision":"approved","reason":"Passed automated content check"}]
```

---

## Promotion Service

### List available plans
```bash
curl http://localhost/promotions/plans
```

### Buy a promotion (auto-activates on purchase)
```bash
curl -X POST http://localhost/promotions/buy \
  -H "Authorization: Bearer <JWT>" \
  -H "Content-Type: application/json" \
  -d '{"listing_id": 1, "plan": "premium"}'
```

### Manually activate an inactive promotion
```bash
curl -X POST http://localhost/promotions/5/activate \
  -H "Authorization: Bearer <JWT>"
```

### Deactivate early
```bash
curl -X POST http://localhost/promotions/5/deactivate \
  -H "Authorization: Bearer <JWT>"
```

### Get promotions for a listing
```bash
curl http://localhost/promotions/listing/1
```

---

## Feed Service

### Get feed (promoted block + regular block)
```bash
curl "http://localhost/feed/?page=1&page_size=20"
```

Response shape:
```json
{
  "promoted": [
    {
      "id": 3,
      "title": "...",
      "category": "electronics",
      "status": "approved",
      "_promo": { "slot": "paid", "plan": "premium", "score": 109.99 }
    }
  ],
  "regular": [ { "id": 1, "title": "..." } ],
  "meta": {
    "promoted_count": 2,
    "regular_count": 18,
    "total": 20,
    "paid_slots_used": 2,
    "recent_slots_used": 1,
    "page": 1,
    "page_size": 20
  }
}
```

### Force-rebuild feed cache
```bash
curl -X POST http://localhost/feed/rebuild
```

---

## Kafka Topics

| Topic | Producer | Consumer | Trigger |
|---|---|---|---|
| `listing.created` | listing-service | moderation-service | POST /listings/ |
| `listing.approved` | moderation-service | feed-service | auto-approve |
| `listing.rejected` | moderation-service | — | auto-reject |
| `promotion.purchased` | promotion-service | — | POST /promotions/buy |
| `promotion.activated` | promotion-service | feed-service | on buy / manual activate |
| `promotion.expired` | promotion-service (expiry worker) | feed-service | background task every 60s |
| `promotion.deactivated` | promotion-service | feed-service | manual deactivate |
| `feed.rebuild_requested` | any external | feed-service | external trigger |

---

## Quick Start

```bash
# 1. Start everything
docker compose up --build

# 2. Wait ~30s for Kafka/Postgres to be ready

# 3. Register a user
TOKEN=$(curl -s -X POST http://localhost/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","username":"testuser","password":"pass123"}' \
  | python3 -c "import sys,json; print(json.load(sys.stdin)['access_token'])")

# 4. Create a listing
curl -X POST http://localhost/listings/ \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"MacBook Pro","description":"M3 Max, 96GB RAM","price":349900,"category":"electronics"}'

# 5. Wait a second for moderation, then check the feed
sleep 2
curl http://localhost/feed/
```
