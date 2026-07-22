from rest_framework.response import Response
from rest_framework import status
from rest_framework.pagination import PageNumberPagination

def success_response(data=None, message="Success", status_code=status.HTTP_200_OK, metadata=None):
    """
    Standard Success Response format for all REST APIs.
    """
    return Response({
        "status": True,
        "message": message,
        "data": data if data is not None else {},
        "metadata": metadata if metadata is not None else {}
    }, status=status_code)


def error_response(message="An error occurred", error_code="ERROR", details=None, status_code=status.HTTP_400_BAD_REQUEST):
    """
    Standard Error Response format for all REST APIs.
    """
    return Response({
        "status": False,
        "message": message,
        "error_code": error_code,
        "details": details if details is not None else {}
    }, status=status_code)


class StandardResultsSetPagination(PageNumberPagination):
    """
    Standard PageNumberPagination that reformats paginated results 
    to fit the INDRA OS API Response Standard.
    """
    page_size = 20
    page_size_query_param = 'page_size'
    max_page_size = 100

    def get_paginated_response(self, data):
        return Response({
            "status": True,
            "message": "Data retrieved successfully",
            "data": data,
            "metadata": {
                "count": self.page.paginator.count,
                "next": self.get_next_link(),
                "previous": self.get_previous_link(),
                "page": self.page.number,
                "pages": self.page.paginator.num_pages
            }
        })
