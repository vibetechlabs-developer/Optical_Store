from django.contrib import admin

from .models import (
    Customer,
    CustomerDemand,
    Notification,
    Product,
    Reservation,
    StockTransfer,
    Store,
    StoreInventory,
)

admin.site.register(Store)
admin.site.register(Product)
admin.site.register(StoreInventory)
admin.site.register(StockTransfer)
admin.site.register(Reservation)
admin.site.register(Customer)
admin.site.register(CustomerDemand)
admin.site.register(Notification)

# Register your models here.
