"""Loopback-only browser fixture using WeFit's real FastAPI router and domain services."""

from fastapi import FastAPI, HTTPException
from fastapi.responses import JSONResponse
from test_waitlist_email_verification import MemoryStore
from test_waitlist_signup import MemoryRepository

from entrypoints.waitlist_delivery import WaitlistDeliverySettings
from entrypoints.waitlist_routes import WaitlistServices, waitlist_router
from modules.waitlist.email_verification import WaitlistEmailVerification
from modules.waitlist.signup import WaitlistSignup

store = MemoryStore()
verification = WaitlistEmailVerification(store, key=bytes(range(32)))
signup = WaitlistSignup(MemoryRepository(), verification, store, key=bytes(range(32, 64)))
delivery = WaitlistDeliverySettings("waitlist@example.com", "wefit-test", "+15005550006")
services = WaitlistServices(verification, signup, delivery.whatsapp_url, None, None)
app = FastAPI()
app.include_router(waitlist_router(lambda: services))


@app.get("/__test/waitlist-inbox")
def inbox(email: str):
    for delivery in reversed(store.deliveries):
        if delivery.email == email:
            return JSONResponse({"code": delivery.code}, headers={"Cache-Control": "no-store"})
    raise HTTPException(404)
