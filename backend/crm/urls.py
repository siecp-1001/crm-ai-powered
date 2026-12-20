from rest_framework.routers import DefaultRouter
from .views import CustomerViewSet, OpportunityViewSet, ActivityViewSet
router = DefaultRouter()
router.register("customers", CustomerViewSet, basename="customer")
router.register("opportunities", OpportunityViewSet, basename="opportunity")
router.register("activities", ActivityViewSet, basename="activity")

urlpatterns = router.urls