import xml.etree.ElementTree as ET
import requests
from flask import Flask, jsonify, render_template

app = Flask(__name__)

# Fallback data to display if Google's feed is temporarily unreachable
FALLBACK_NOTES = [
    {
        "title": "June 15, 2026",
        "updated": "2026-06-15T00:00:00-07:00",
        "link": "https://docs.cloud.google.com/bigquery/docs/release-notes#June_15_2026",
        "content_html": """<h3>Feature</h3>
<p>Use Gemini Cloud Assist to analyze your SQL queries and receive recommendations to <a href="https://docs.cloud.google.com/bigquery/docs/use-cloud-assist#optimize-query">optimize query performance in BigQuery</a>. This feature is available to customers who use BigQuery editions. This feature is in Preview.</p>
<h3>Issue</h3>
<p>Support for configuring daily token quotas for BigQuery generative AI functions has been temporarily disabled. We are working to restore this feature as soon as possible.</p>
<h3>Feature</h3>
<p>You can resize the width of table columns in BigQuery Studio for BigQuery listings such as datasets, repositories, job history, and connections. To resize a column, hover over the column divider and drag it to your preferred width.</p>"""
    },
    {
        "title": "June 11, 2026",
        "updated": "2026-06-11T00:00:00-07:00",
        "link": "https://docs.cloud.google.com/bigquery/docs/release-notes#June_11_2026",
        "content_html": """<h3>Feature</h3>
<p>BigQuery now supports customer-managed encryption keys (CMEK) for connections to external data sources. You can use Cloud KMS keys to encrypt credentials and metadata for your external connections.</p>
<h3>Change</h3>
<p>The billing export schema for BigQuery reservation usage has been updated to include reservation names in the resource labels field. This change simplifies tracking of reservation-level costs.</p>"""
    }
]

def fetch_and_parse_feed():
    url = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
    }
    
    try:
        response = requests.get(url, headers=headers, timeout=10)
        response.raise_for_status()
        
        # Parse Atom feed XML
        # Atom feed namespace: http://www.w3.org/2005/Atom
        root = ET.fromstring(response.content)
        ns = {'atom': 'http://www.w3.org/2005/Atom'}
        
        entries = []
        for entry in root.findall('atom:entry', ns):
            title_elem = entry.find('atom:title', ns)
            title = title_elem.text if title_elem is not None else "Unknown Date"
            
            updated_elem = entry.find('atom:updated', ns)
            updated = updated_elem.text if updated_elem is not None else ""
            
            # Find alternative link
            link = ""
            link_elem = entry.find("atom:link[@rel='alternate']", ns)
            if link_elem is not None:
                link = link_elem.attrib.get('href', '')
            else:
                link_elem = entry.find("atom:link", ns)
                if link_elem is not None:
                    link = link_elem.attrib.get('href', '')
                    
            content_elem = entry.find('atom:content', ns)
            content_html = content_elem.text if content_elem is not None else ""
            
            entries.append({
                'title': title,
                'updated': updated,
                'link': link,
                'content_html': content_html
            })
            
        return entries, False
    except Exception as e:
        print(f"Error fetching BigQuery release notes: {e}")
        # Return fallback mock data if fetch fails
        return FALLBACK_NOTES, True

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    entries, is_fallback = fetch_and_parse_feed()
    return jsonify({
        'entries': entries,
        'is_fallback': is_fallback
    })

if __name__ == '__main__':
    app.run(host='127.0.0.1', port=5000, debug=True)
