import os
import re
import time
import requests
import xml.etree.ElementTree as ET
from flask import Flask, jsonify, render_template, request
from bs4 import BeautifulSoup

app = Flask(__name__)

# Cache configuration
FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
cache = {
    "data": None,
    "last_fetched": 0
}
CACHE_DURATION_SECS = 1800  # 30 minutes cache

def parse_release_notes():
    """Fetches and parses the BigQuery release notes XML feed."""
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
    }
    response = requests.get(FEED_URL, headers=headers, timeout=15)
    response.raise_for_status()
    
    # Parse XML
    root = ET.fromstring(response.content)
    ns = {'atom': 'http://www.w3.org/2005/Atom'}
    
    entries = root.findall('atom:entry', ns)
    parsed_updates = []
    
    for entry in entries:
        date_str = entry.find('atom:title', ns).text
        updated_str = entry.find('atom:updated', ns).text
        
        # Link
        link_el = entry.find('atom:link', ns)
        link = link_el.attrib.get('href') if link_el is not None else "https://cloud.google.com/bigquery/docs/release-notes"
        
        # Parse XML HTML content
        content_el = entry.find('atom:content', ns)
        if content_el is not None and content_el.text:
            soup = BeautifulSoup(content_el.text, 'html.parser')
            
            current_type = "Update"
            current_content = []
            update_index = 0
            
            # Group children by <h3> tags
            for child in soup.contents:
                name = getattr(child, 'name', None)
                if name == 'h3':
                    # Save accumulated content before moving to the next section
                    if current_content:
                        html_text = "".join(str(c) for c in current_content).strip()
                        # Clean HTML text for plain-text extraction
                        plain_text = BeautifulSoup(html_text, 'html.parser').get_text(separator=" ").strip()
                        plain_text = re.sub(r'\s+', ' ', plain_text)
                        
                        parsed_updates.append({
                            'id': f"{updated_str}_{update_index}",
                            'date': date_str,
                            'updated': updated_str,
                            'type': current_type,
                            'content_html': html_text,
                            'content_text': plain_text,
                            'link': f"{link}#{date_str.replace(' ', '_').replace(',', '')}" # GCP styles their anchors by date
                        })
                        update_index += 1
                        current_content = []
                    current_type = child.get_text().strip()
                else:
                    current_content.append(child)
            
            # Save final group
            if current_content or current_type:
                html_text = "".join(str(c) for c in current_content).strip() if current_content else ""
                plain_text = BeautifulSoup(html_text, 'html.parser').get_text(separator=" ").strip() if html_text else ""
                plain_text = re.sub(r'\s+', ' ', plain_text)
                
                parsed_updates.append({
                    'id': f"{updated_str}_{update_index}",
                    'date': date_str,
                    'updated': updated_str,
                    'type': current_type,
                    'content_html': html_text,
                    'content_text': plain_text,
                    'link': f"{link}#{date_str.replace(' ', '_').replace(',', '')}"
                })
                
    return parsed_updates

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/notes')
def get_notes():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    now = time.time()
    
    if force_refresh or not cache["data"] or (now - cache["last_fetched"] > CACHE_DURATION_SECS):
        try:
            notes = parse_release_notes()
            cache["data"] = notes
            cache["last_fetched"] = now
            return jsonify({
                "success": True,
                "data": notes,
                "cached": False,
                "timestamp": now
            })
        except Exception as e:
            # If fetch fails but we have cached data, return cache with a warning
            if cache["data"]:
                return jsonify({
                    "success": True,
                    "data": cache["data"],
                    "cached": True,
                    "warning": f"Live refresh failed, using cached data. Error: {str(e)}",
                    "timestamp": cache["last_fetched"]
                })
            return jsonify({
                "success": False,
                "error": str(e)
            }), 500
            
    return jsonify({
        "success": True,
        "data": cache["data"],
        "cached": True,
        "timestamp": cache["last_fetched"]
    })

if __name__ == '__main__':
    app.run(debug=True, port=5000)
