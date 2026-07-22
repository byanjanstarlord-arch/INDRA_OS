from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.utils import timezone
from machines.models import Plant, Zone, Machine, Sensor
from workers.models import Worker, WorkerAssignment
from runtime.models import RuntimeEvent
from permits.models import WorkPermit
from maintenance.models import MaintenanceTask, MachineHealth
from mission_control.models import Incident

User = get_user_model()

class Command(BaseCommand):
    """
    Management command to seed the database with mock industrial plant data.
    """
    help = 'Seeds the database with initial industrial mock data.'

    def handle(self, *args, **options):
        self.stdout.write('Seeding mock data...')

        # 1. Create default users
        admin_user, created = User.objects.get_or_create(
            username='admin',
            defaults={'email': 'admin@indra.os', 'is_staff': True, 'is_superuser': True}
        )
        if created:
            admin_user.set_password('adminpassword')
            admin_user.save()
            self.stdout.write('Created superuser admin/adminpassword')

        supervisor_user, _ = User.objects.get_or_create(
            username='supervisor',
            defaults={'email': 'supervisor@indra.os', 'is_staff': True}
        )
        if _:
            supervisor_user.set_password('supervisorpassword')
            supervisor_user.save()

        # 2. Plant & Zones
        plant, _ = Plant.objects.get_or_create(
            name='INDRA Heavy Machinery Plant Alpha',
            defaults={'location': 'Sector 4, Industrial Area'}
        )

        zone_a, _ = Zone.objects.get_or_create(
            name='Zone A: Warehouse & Logistics',
            defaults={'plant': plant, 'zone_type': 'Logistics', 'risk_level': 'Medium'}
        )
        
        zone_b, _ = Zone.objects.get_or_create(
            name='Zone B: Assembly & Machining',
            defaults={'plant': plant, 'zone_type': 'Production', 'risk_level': 'Low'}
        )

        zone_c, _ = Zone.objects.get_or_create(
            name='Zone C: Boiler & Steam Plant',
            defaults={'plant': plant, 'zone_type': 'Hazardous', 'risk_level': 'High'}
        )

        # 3. Machines & Health
        machine_1, _ = Machine.objects.get_or_create(
            machine_code='CNC-101',
            defaults={
                'machine_name': 'CNC Press M-101',
                'zone': zone_b,
                'category': 'Production',
                'status': 'Active'
            }
        )
        MachineHealth.objects.get_or_create(
            machine=machine_1,
            defaults={'health_score': 98.4, 'condition': 'Good'}
        )

        machine_2, _ = Machine.objects.get_or_create(
            machine_code='BLR-202',
            defaults={
                'machine_name': 'High-Pressure Steam Boiler B-202',
                'zone': zone_c,
                'category': 'Power Plant',
                'status': 'Active'
            }
        )
        MachineHealth.objects.get_or_create(
            machine=machine_2,
            defaults={'health_score': 82.1, 'condition': 'Fair'}
        )

        # 4. Sensors
        Sensor.objects.get_or_create(
            sensor_name='Boiler Temperature Sensor T-202',
            defaults={
                'sensor_type': 'Thermal',
                'zone': zone_c,
                'machine': machine_2,
                'status': 'Active'
            }
        )

        Sensor.objects.get_or_create(
            sensor_name='Smoke Detector S-102',
            defaults={
                'sensor_type': 'Smoke',
                'zone': zone_a,
                'status': 'Active'
            }
        )

        # 5. Workers
        worker_1, _ = Worker.objects.get_or_create(
            employee_id='EMP-001',
            defaults={
                'first_name': 'John',
                'last_name': 'Doe',
                'designation': 'CNC Machine Operator',
                'department': 'Production',
                'status': 'Active'
            }
        )
        WorkerAssignment.objects.get_or_create(
            worker=worker_1,
            defaults={
                'zone': zone_b,
                'machine': machine_1,
                'shift': 'Day',
                'assignment_status': 'Active',
                'supervisor': admin_user,
                'assigned_from': timezone.now(),
                'assigned_until': timezone.now() + timezone.timedelta(days=365)
            }
        )

        worker_2, _ = Worker.objects.get_or_create(
            employee_id='EMP-002',
            defaults={
                'first_name': 'Jane',
                'last_name': 'Smith',
                'designation': 'Boiler Control Specialist',
                'department': 'Maintenance',
                'status': 'Active'
            }
        )

        # 6. Permits
        WorkPermit.objects.get_or_create(
            permit_number='PERMIT-2026-001',
            defaults={
                'permit_type': 'Hot Work',
                'title': 'Weld repairs on Boiler B-202 piping',
                'description': 'Requires high-temperature cutting and welding.',
                'worker': worker_2,
                'supervisor': supervisor_user,
                'zone': zone_c,
                'status': 'Approved',
                'start_time': timezone.now() - timezone.timedelta(hours=2),
                'end_time': timezone.now() + timezone.timedelta(hours=6)
            }
        )

        # 7. Incidents
        Incident.objects.get_or_create(
            incident_number='INC-041',
            defaults={
                'title': 'High temperature alert on Boiler B-202',
                'description': 'Boiler core temp exceeded safety limit (reaches 105°C).',
                'category': 'Equipment Failure',
                'severity': 'High',
                'status': 'Open',
                'zone': zone_c,
                'detected_at': timezone.now() - timezone.timedelta(minutes=15)
            }
        )

        # 8. Runtime Events
        RuntimeEvent.objects.get_or_create(
            event_name='TemperatureAnomalyDetected',
            defaults={
                'event_category': 'Sensor',
                'event_source': 'Telemetry Receiver',
                'severity': 'High',
                'payload': {
                    'description': 'Sensor T-202 reading 105.4°C',
                    'limit': '100°C',
                    'zone': 'Zone C: Boiler & Steam Plant'
                },
                'occurred_at': timezone.now() - timezone.timedelta(minutes=15),
                'status': 'Completed'
            }
        )

        RuntimeEvent.objects.get_or_create(
            event_name='MaintenanceTaskAssigned',
            defaults={
                'event_category': 'Maintenance',
                'event_source': 'Scheduling Service',
                'severity': 'Info',
                'payload': {
                    'description': 'Task CNC-101 scheduled calibration',
                    'assigned_to': 'Jane Smith'
                },
                'occurred_at': timezone.now() - timezone.timedelta(hours=1),
                'status': 'Completed'
            }
        )

        self.stdout.write(self.style.SUCCESS('Successfully seeded industrial mock data.'))
