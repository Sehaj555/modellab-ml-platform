from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.parameter import Parameter
from app.schemas.parameter import ParameterCreate, ParameterResponse, ParameterUpdate
from app.models.run import Run

router=APIRouter(
    prefix="/runs",
    tags=["Parameters"]
)

# Post/ Createing a parameter
@router.post("/{run_id}/parameters", response_model=ParameterResponse)
def create_parameter(
    run_id:int,
    parameter: ParameterCreate,
    db: Session=Depends(get_db)
):

    # Check whether run exists
    run = (db.query(Run).filter(Run.id == run_id).first())
    if not run:
        raise HTTPException(status_code=404,detail="Run not found")
    
    new_parameter=Parameter(run_id=run_id, name=parameter.name, value=parameter.value)
    db.add(new_parameter)
    db.commit()
    db.refresh(new_parameter)

    return new_parameter


# Get all parameters of a run
@router.get("/{run_id}/parameters", response_model=list[ParameterResponse])
def get_parameters(
    run_id:int,
    db:Session=Depends(get_db)
):
    parameters=(db.query(Parameter).filter(Parameter.run_id==run_id).all())
    return parameters

# Get one parameter
@router.get("/{run_id}/parameters/{parameter_id}", response_model=ParameterResponse)
def get_parameter(
    run_id:int,
    parameter_id:int,
    db:Session=Depends(get_db)
):
    parameter=(db.query(Parameter).filter(Parameter.id==parameter_id, Parameter.run_id==run_id).first())
    if not parameter:
        raise HTTPException(statuc_code=404,detail="Parameter not found")
    return parameter

#UPDATE parameter
@router.put("/{run_id}/parameters/{parameter_id}",response_model=ParameterResponse)
def update_parameter(
    run_id: int,
    parameter_id: int,
    parameter_data: ParameterUpdate,
    db: Session = Depends(get_db)
):
    existing_parameter = (db.query(Parameter).filter(Parameter.id == parameter_id,Parameter.run_id == run_id).first())
    if not existing_parameter:
        raise HTTPException(status_code=404,detail="Parameter not found")
    existing_parameter.name=parameter_data.name
    existing_parameter.value=parameter_data.value

    db.commit()
    db.refresh(existing_parameter)

    return existing_parameter

# DELETE parameter
@router.delete("/{run_id}/parameters/{parameter_id}")
def delete_parameter(
    run_id: int,
    parameter_id: int,
    db: Session = Depends(get_db)
):
    parameter = (
        db.query(Parameter).filter(Parameter.id == parameter_id,Parameter.run_id == run_id).first())
    if not parameter:
        raise HTTPException(status_code=404,detail="Parameter not found")

    db.delete(parameter)
    db.commit()

    return {"message": "Parameter deleted successfully"}
