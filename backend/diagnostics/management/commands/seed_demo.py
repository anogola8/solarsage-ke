from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from diagnostics.models import Installation, DiagnosticSession, DiagnosticFinding
from diagnostics.services.diagnosis import run_diagnostic

class Command(BaseCommand):
    help = "Seed demo data for presentation (Users, Assets, Sessions)."

    def handle(self, *args, **options):
        self.stdout.write("Creating demo users...")
        
        # Create Technician
        tech, _ = User.objects.get_or_create(username="technician_kamau", defaults={"email": "kamau@solarsage.co.ke"})
        tech.set_password("techpass123")
        tech.save()
        tech.profile.role = "technician"
        tech.profile.save()

        # Create Installations
        self.stdout.write("Creating installations...")
        assets = [
            ("Karen Primary School", "school", "Nairobi, Karen", 5000, 400),
            ("Mama Njeri's Shop", "business", "Nakuru, CBD", 1000, 100),
            ("St. Mary's Clinic", "institution", "Kisumu", 8000, 800),
            ("Ruiru Community Center", "community", "Kiambu, Ruiru", 3000, 200),
        ]
        
        created_assets = []
        for name, itype, loc, watts, ah in assets:
            asset, _ = Installation.objects.get_or_create(
                name=name, 
                defaults={
                    "installation_type": itype, 
                    "location": loc, 
                    "panel_rated_watts": watts, 
                    "battery_capacity_ah": ah
                }
            )
            created_assets.append(asset)

        # Run Diagnostics
        self.stdout.write("Running demo diagnostics...")
        
        # Scenario 1: Shading at the school
        run_diagnostic(
            symptoms={"system_not_charging": True, "panel_visible_obstruction": True, "sunlight_adequate": True},
            installation=created_assets[0],
            user=tech
        )

        # Scenario 2: Overload at Mama Njeri's
        run_diagnostic(
            symptoms={"ac_load_too_high": True, "load_increased_recently": True, "inverter_overheating": True},
            installation=created_assets[1],
            user=tech
        )

        # Scenario 3: Swollen battery at the Clinic (Hazard)
        run_diagnostic(
            symptoms={"battery_swollen_case": True, "battery_hot_to_touch": True},
            installation=created_assets[2],
            user=tech
        )

        # Scenario 4: Old battery at Community Center
        run_diagnostic(
            symptoms={"battery_age_years": 5.0, "battery_rapid_discharge": True, "system_not_charging": False},
            installation=created_assets[3],
            user=tech
        )

        self.stdout.write(self.style.SUCCESS("Demo data seeded successfully!"))
