from sqlalchemy.orm import Session
from app.models.driver import Driver

def create_driver(db: Session, license_number, experience_years, address, user_id):
    driver = Driver(
        license_number=license_number,
        experience_years=experience_years,
        address=address,
        user_id=user_id,
    )
    db.add(driver)
    db.commit()
    db.refresh(driver)
    return driver

def get_drivers(db: Session):
    return db.query(Driver).all()

def get_driver_by_license(db: Session, license_number: str):
    return db.query(Driver).filter(Driver.license_number == license_number).first()