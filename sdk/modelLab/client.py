import httpx

class ModelLab:

    # client = ModelLab(
    #     base_url="http://127.0.0.1:8000/api/v1",
    #     token="YOUR_JWT_TOKEN"
    # )

    def __init__(self, base_url:str, token:str):
        self.base_url=base_url.rstrip("/")
        self.token=token

    def _headers(self):
        return {"Authorization": f"Bearer {self.token}"}

    # for testing purposes
    # def _headers(self):
    #     print("TOKEN BEING SENT:", self.token)

    #     return {
    #         "Authorization": f"Bearer {self.token}"
    #     }


    # GENERIC METHODS
    
    # client.get("/projects/")
    def get(self, endpoint:str):
        response=httpx.get(
            f"{self.base_url}{endpoint}",
            headers=self._headers()
        )

        response.raise_for_status() # error checker for the HTTP response
                                    # continues if 200(OK), 201(Created) or 204 (No Content) else not
        return response.json()


    
    # client.post(
    #     "/projects/",
    #     {
    #         "name": "My ML Project",
    #         "description": "Test project"
    #     }
    # )
    def post(self, endpoint:str, data:dict=None):
        response=httpx.post(
            f"{self.base_url}{endpoint}",
            json=data,
            headers=self._headers()
        )
        response.raise_for_status()
        return response.json()


    # client.put(
    #     "/projects/3",
    #     {
    #         "name": "Updated Project",
    #         "description": "Updated description"
    #     }
    # )
    def put(self, endpoint:str, data:dict):
        response=httpx.put(
            f"{self.base_url}{endpoint}",
            json=data,
            headers=self._headers()
        )
        response.raise_for_status()
        return response.json()


    # client.delete("/projects/3")
    def delete(self, endpoint:str):
        response=httpx.delete(
            f"{self.base_url}{endpoint}",
            headers=self._headers
        )
        response.raisde_for_status()
        return response.json()
    


    # PROJECT RELATED METHODS

    def create_project(self, name:str, description:str):
        return self.post("/projects/",
                            {"name":name, "description":description}
                        )
    
    # gives the cient convenience of directly writing client.get_projects()            )
    def get_projects(self):
        return self.get("/projects/")

    def get_project(self, project_id:int):
        return self.get(f"/projects/{project_id}")

    def update_project(self, project_id: int, name: str, description: str):
        return self.put(
            f"/projects/{project_id}",
            {"name": name,"description": description}
        )

    def delete_project(self, project_id:int):
        return self.delete(f"/projects/{project_id}")




    # EXPERIMENT RELATED METHODS

    def create_experiment(self, project_id:int, name:str, description:str):
        return self.post(
            f"/projects/{project_id}/experiments",
            {"name":name, "description":description}
        )

    def get_experiments(self, project_id:int):
        return self.get(f"/projects/{project_id}/experiments")

    def get_experiment(self, project_id:int, experiment_id:int):
        return self.get(
            f"/projects/{project_id}/experiments/{experiment_id}"
        )
    
    def update_experiment(self, project_id: int,experiment_id:int, name: str, description: str):
            return self.put(
                f"/projects/{project_id}/experiments/{experiment_id}",
                {"name": name,"description": description}
            )

    def delete_experiment(self, project_id:int, experiment_id:int):
        return self.delete(
            f"/projects/{project_id}/experiemnts/{experiment_id}"
        )



    # RUN RELATED METHODS

    def create_run(self, experiment_id:int, model_name:str):
        return self.post(
            f"/experiments/{experiment_id}/runs",
            {"model_name":model_name}
        )
    
    def get_runs(self, experiment_id:int):
        return self.get(f"/experiments/{experiment_id}/runs")
    
    def get_experiment(self, experiment_id:int, run_id:int):
        return self.get(
            f"/experiments/{experiment_id}/runs/{run_id}"
        )

    def update_run(self, experiment_id:int, run_id:int, model_name:str, status:str):
        return self.post(
            f"/experiments/{experiment_id}/runs/{run_id}",
            {"model_name":model_name, "status":status}
        )

    def delete_run(self, experiment_id: int, run_id: int):
        return self.delete(
            f"/experiments/{experiment_id}/runs/{run_id}"
        )


    def start_run(self, experiment_id:int , run_id:int):
        return self.post(
            f"/experiments/{experiment_id}/runs/{run_id}/start"
        )

    def complete_run(self,experiment_id:int, run_id:int):
        return self.post(
            f"/experiments/{experiment_id}/runs/{run_id}/complete"
        )



    # PARAMETER RELATED METHODS

    def create_parameter(self, run_id: int, name: str, value: str):
        return self.post(
            f"/runs/{run_id}/parameters",
            {"name": name,"value": value}
        )

    def get_parameters(self, run_id: int):
        return self.get(f"/runs/{run_id}/parameters")


    def get_parameter(self, run_id: int, parameter_id: int):
        return self.get(f"/runs/{run_id}/parameters/{parameter_id}")


    def update_parameter(self, run_id: int, parameter_id: int, name: str, value: str):
        return self.put(
            f"/runs/{run_id}/parameters/{parameter_id}",
            {"name": name, "value": value}
        )


    def delete_parameter(self, run_id: int, parameter_id: int):
        return self.delete(f"/runs/{run_id}/parameters/{parameter_id}")



    # METRICS RELATED METHODS

    def create_metric(self, run_id:int, name:str, value:float):
        return self.post(
            f"/runs/{run_id}/metrics",
            {"name":name, "value":value}
        )

    def get_metrics(self, run_id:int, metric_id:int):
        return self.get(f"/runs/{run_id}/metrics")

    def get_metric(self, run_id:int, metric_id:int):
        return self.get(f"/runs/{run_id}/metrics/{metric_id}")

    def update_metric(self, run_id:int, metric_id:int, name:str, value:float):
        return self.put(
            f"/runs/{run_id}/metrics/{metric_id}",
            {"name":name, "value":value}
        )

    def delete_metric(self, run_id, metric_id:int):
        return self.delete(f"runs/{run_id}/metrics/{metric_id}")



    # MODEL VERSION BASED METHODS

    def create_model_version(self,run_id: int,version: str,model_name: str,file_path: str):
        return self.post(
            f"/runs/{run_id}/model-versions",
            {"version": version, "model_name": model_name,"file_path": file_path}
        )

    def get_model_versions(self, run_id: int):
        return self.get(f"/runs/{run_id}/model-versions")

    def get_model_version(self, run_id: int, model_version_id: int):
        return self.get(f"/runs/{run_id}/model-versions/{model_version_id}")


    def update_model_version(self, run_id: int, model_version_id: int, version: str, model_name: str, file_path: str):
        return self.put(
            f"/runs/{run_id}/model-versions/{model_version_id}",
            {"version": version, "model_name": model_name, "file_path": file_path}
        )


    def delete_model_version(self, run_id: int, model_version_id: int):
        return self.delete(f"/runs/{run_id}/model-versions/{model_version_id}")


# login and register use OAuth2PasswordRequestForm => they expect form data => no sdk functions


    def get_project_summary(self, project_id: int):
        return self.get(f"/projects/{project_id}/summary")

    def compare_runs(self, project_id: int, experiment_id: int):
        return self.get(f"/projects/{project_id}/experiments/{experiment_id}/compare")