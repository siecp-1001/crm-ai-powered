from django.db.models import Q
from rest_framework import viewsets
from .models import Task
from .serializers import TaskSerializer


class TaskViewSet(viewsets.ModelViewSet):
    """Each user see his own table and do what igave him """


    serializer_class = TaskSerializer


    def get_queryset(self):
        qs = Task.objects.filter(owner=self.request.user)
        p=self.request.query_params
        if p.get("status"):
            qs =qs.filter(status=p.get("status"))
        if p.get("priority"):
            qs=qs.filter(priority=p.get("priority"))
        if p.get("q"):
            qs=qs.filter(
                Q(title__icontains=p.get("q")) | Q(description__icontains=p.get("q"))
            )
                    
        return qs

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)