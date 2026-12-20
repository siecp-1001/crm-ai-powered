from rest_framework import serializers
from .models import Customer, Opportunity , Activity


class CustomerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Customer
        fields = ["id", "name", "company", "email", "phone", "created_at"]
        read_only_fields = ["id", "created_at"]


class OpportunitySerializer(serializers.ModelSerializer):
    customer_name = serializers.CharField(source="customer.name", read_only=True)

    class Meta:
        model = Opportunity
        fields = [
            "id", "title", "customer", "customer_name",
            "stage", "expected_revenue", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def validate_customer(self, customer):
        # A user can only link their own customers.
        if customer and customer.owner != self.context["request"].user:
            raise serializers.ValidationError("Unknown customer.")
        return customer
    
    def validate_expected_revenue(self, value):
        if value < 0:
            raise serializers.ValidationError("Revenue can't be negative.")
        return value



class ActivitySerializer(serializers.ModelSerializer):
    class Meta:
        model = Activity
        fields = [
            "id", "opportunity", "kind", "summary", "due_date", "done", "created_at"
        ]
        read_only_fields = ["id", "created_at"]

    def validate_opportunity(self, opportunity):
        # A user can only link their own opportunities.
        if opportunity.owner != self.context["request"].user:
            raise serializers.ValidationError("Unknown opportunity.")
        return opportunity    