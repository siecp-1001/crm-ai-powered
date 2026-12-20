from rest_framework import viewsets
from .models import Customer, Opportunity, Activity
from .serializers import CustomerSerializer, OpportunitySerializer, ActivitySerializer


class OwnedViewSet(viewsets.ModelViewSet):
    """Each user only sees and edits their own records."""

    def get_queryset(self):
        return self.queryset.model.objects.filter(owner=self.request.user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class CustomerViewSet(OwnedViewSet):
    queryset = Customer.objects.all()
    serializer_class = CustomerSerializer


class OpportunityViewSet(OwnedViewSet):
    queryset = Opportunity.objects.select_related("customer")
    serializer_class = OpportunitySerializer


class ActivityViewSet(OwnedViewSet):
    queryset = Activity.objects.all()
    serializer_class = ActivitySerializer

    def get_queryset(self):
        qs = super().get_queryset()
        opp = self.request.query_params.get("opportunity")
        if opp:
            if not opp.isdigit():
                return qs.none()
            return qs.filter(opportunity_id=opp)
        return qs