import logging
import sys
import os

def get_app_logger(name="sage_app"):
    logger = logging.getLogger(name)
    
    # If handlers are already configured, don't duplicate them
    if not logger.handlers:
        logger.setLevel(logging.INFO)
        
        formatter = logging.Formatter('%(asctime)s - %(levelname)s - %(message)s')
        
        # Console Handler (use sys.stdout, let Uvicorn handle it or fallback to print)
        console_handler = logging.StreamHandler(sys.stdout)
        console_handler.setFormatter(formatter)
        logger.addHandler(console_handler)
        
        # File Handler (logs to backend/app.log)
        log_file_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "app.log")
        file_handler = logging.FileHandler(log_file_path, encoding='utf-8')
        file_handler.setFormatter(formatter)
        logger.addHandler(file_handler)
        
    return logger

# Create a singleton instance to use everywhere
app_logger = get_app_logger()
